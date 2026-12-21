"""Épisodes : lancement (admission), suivi, compteur d'usage, reprise, redessin."""
import asyncio

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app import budget, lettering, storage, usage
from app.config import get_settings
from app.db import get_session
from app.i18n import tr
from app.models import (
    Character,
    ContestEntry,
    Episode,
    EpisodeCharacter,
    Like,
    Page,
    Publication,
    Series,
    User,
)
from app.pipeline.runner import delivered_images, folder, remaining_images
from app.plans import MIN_PAGES
from app.queue import enqueue
from app.routers.series import owned_series, refuse_blocked, refuse_protected
from app.schemas import EpisodeIn, RedrawIn, TextsIn, TranslateIn
from app.security import verified_user
from app.services import current_plan

router = APIRouter(tags=["épisodes"])
RUNNING = ("queued", "designing", "writing", "moderating", "drawing")


def limit(message: str) -> HTTPException:
    return HTTPException(403, {"code": "plan_limit", "message": message})


async def owned_episode(session: AsyncSession, user: User, episode_id: str) -> Episode:
    episode = (await session.execute(
        select(Episode).join(Series).where(Episode.id == episode_id, Series.owner_id == user.id)
        .options(selectinload(Episode.pages), selectinload(Episode.series),
                 selectinload(Episode.cast).selectinload(EpisodeCharacter.character))
    )).scalar_one_or_none()
    if not episode:
        raise HTTPException(404, "Épisode introuvable.")
    return episode


async def reserve_or_402(session: AsyncSession, user: User, episode: Episode) -> None:
    try:
        await usage.reserve(session, user.id, episode.id, await remaining_images(session, episode))
    except usage.InsufficientCredits as e:
        await session.rollback()
        raise HTTPException(402, {"code": "insufficient_credits", "message": str(e), "needed": e.needed, "balance": e.balance}) from None


@router.post("/series/{series_id}/episodes", status_code=202)
async def create_episode(series_id: str, body: EpisodeIn, user: User = Depends(verified_user), session: AsyncSession = Depends(get_session)):
    """Admission d'un nouvel épisode : limites du plan, modération du texte saisi, réserve de crédits, puis file d'attente."""
    series = await owned_series(session, user, series_id)
    if any(e.status in RUNNING for e in series.episodes):
        raise HTTPException(409, "Un épisode de cette série est déjà en cours de génération.")
    if any(e.status == "failed" for e in series.episodes):
        raise HTTPException(409, {"code": "episode_failed", "message": "Un épisode de cette série est interrompu : reprenez-le ou abandonnez-le (page de l'épisode) avant d'en lancer un nouveau."})

    plan, _ = await current_plan(session, user.id)
    if not MIN_PAGES <= body.page_count <= plan.max_pages:
        raise limit(f"Le plan {plan.name} permet de {MIN_PAGES} à {plan.max_pages} pages par épisode.")
    ids = list(dict.fromkeys(body.character_ids))
    if len(ids) > plan.max_characters:
        raise limit(f"Le plan {plan.name} permet {plan.max_characters} personnages par épisode.")
    if series.palette == "color" and not plan.color:
        raise limit(f"La couleur n'est pas incluse dans le plan {plan.name}.")
    cast = [c for c in series.characters if c.id in ids]
    if len(cast) != len(ids):
        raise HTTPException(422, "Un des personnages n'appartient pas à cette série.")

    await refuse_blocked(session, user, body.direction)
    refuse_protected(body.direction)
    await budget.guard(session)

    number = (await session.execute(select(func.coalesce(func.max(Episode.number), 0)).where(Episode.series_id == series.id))).scalar_one() + 1
    episode = Episode(series_id=series.id, number=number, direction=body.direction, page_count=body.page_count,
                      lettering=lettering.mode_for(user))
    session.add(episode)
    await session.flush()
    session.add_all(EpisodeCharacter(episode_id=episode.id, character_id=c.id) for c in cast)
    await session.flush()
    await reserve_or_402(session, user, episode)
    await session.commit()
    await enqueue("run_episode", episode.id)
    return {"id": episode.id, "number": number, "status": episode.status}


async def episode_out(session: AsyncSession, e: Episode) -> dict:
    """État complet d'un épisode (épisode chargé avec ses pages, sa série et sa distribution)."""
    return {
        "id": e.id, "series_id": e.series_id, "number": e.number, "title": e.title, "status": e.status, "error": tr(e.error),
        "page_count": e.page_count, "direction": e.direction, "summary": e.summary, "lettering": e.lettering,
        "language": e.series.language,
        "translations": {k: {**v, "error": tr(v.get("error", ""))} for k, v in (e.translations or {}).items()},
        "cast": [{"id": ec.character.id, "name": ec.character.name, "sheet_url": storage.url(ec.character.sheet_path)} for ec in e.cast],
        "pages": [{"id": p.id, "number": p.number, "status": p.status, "url": storage.url(p.image_path), "attempts": p.attempts,
                   "editor_note": p.editor_note, "texts": lettering.texts_of(p.layout),
                   "translations": {lang: {"url": storage.url(t["path"]), "texts": lettering.translated_texts(p.layout, lang)}
                                    for lang, t in ((p.layout or {}).get("translations") or {}).items()}} for p in e.pages],
        "usage": await usage.episode_usage(session, e.id),
        "share_url": f"{get_settings().frontend_url.split(',')[0].strip().rstrip('/')}/lire/{e.share_token}" if e.share_token else None,
    }


@router.get("/episodes/{episode_id}")
async def get_episode(episode_id: str, user: User = Depends(verified_user), session: AsyncSession = Depends(get_session)):
    """État complet de l'épisode ; le frontend l'interroge toutes les 2 s pendant la génération.
    L'enseignant d'un élève le lit aussi (lecture seule : `readonly`)."""
    from app.routers.classes import teacher_can_read
    if user.role != "eleve" and await teacher_can_read(session, user, episode_id):
        episode = (await session.execute(
            select(Episode).where(Episode.id == episode_id)
            .options(selectinload(Episode.pages), selectinload(Episode.series),
                     selectinload(Episode.cast).selectinload(EpisodeCharacter.character))
        )).scalar_one()
        if episode.series.owner_id != user.id:
            return {**await episode_out(session, episode), "readonly": True}
    return await episode_out(session, await owned_episode(session, user, episode_id))


@router.get("/episodes/{episode_id}/usage")
async def get_usage(episode_id: str, user: User = Depends(verified_user), session: AsyncSession = Depends(get_session)):
    """Tokens, images et crédits de l'épisode, avec le détail par étape."""
    e = await owned_episode(session, user, episode_id)
    return await usage.episode_usage(session, e.id)


@router.post("/episodes/{episode_id}/resume", status_code=202)
async def resume(episode_id: str, user: User = Depends(verified_user), session: AsyncSession = Depends(get_session)):
    """Reprend un épisode interrompu : seul ce qui manque est réservé puis dessiné."""
    e = await owned_episode(session, user, episode_id)
    if e.status != "failed":
        raise HTTPException(409, "Seul un épisode interrompu peut être repris.")
    await budget.guard(session)
    for p in e.pages:
        if p.status == "failed":
            p.status = "pending"
    await reserve_or_402(session, user, e)
    e.status, e.error = "queued", ""
    await session.commit()
    await enqueue("run_episode", e.id)
    return {"id": e.id, "status": e.status}


async def abandon_episode(session: AsyncSession, e: Episode) -> None:
    """Abandon d'un épisode interrompu ou refusé : rien n'est plus dessiné, la réserve restante est rendue.
    Les images déjà livrées restent facturées et visibles."""
    if e.status not in ("failed", "blocked"):
        raise HTTPException(409, "Seul un épisode interrompu ou refusé peut être abandonné.")
    e.status = "canceled"
    await usage.settle(session, e.series.owner_id, e.id, await delivered_images(session, e.id))


async def delete_episode(session: AsyncSession, e: Episode) -> int:
    """Supprime pour de bon un épisode abandonné : pages, images, distribution et publication.
    Son numéro redevient libre s'il était le dernier ; l'historique des crédits et des coûts IA est conservé."""
    if e.status != "canceled":
        raise HTTPException(409, "Abandonnez d'abord l'épisode : seul un épisode abandonné peut être supprimé.")
    await usage.settle(session, e.series.owner_id, e.id, await delivered_images(session, e.id))   # rien ne reste réservé
    pages = (await session.execute(select(Page).where(Page.episode_id == e.id))).scalars().all()
    files = [p.image_path for p in pages if p.image_path]
    number = e.number
    pubs = select(Publication.id).where(Publication.episode_id == e.id)
    await session.execute(delete(Like).where(Like.publication_id.in_(pubs)))
    await session.execute(delete(ContestEntry).where(ContestEntry.publication_id.in_(pubs)))
    await session.execute(delete(Publication).where(Publication.episode_id == e.id))
    await session.execute(delete(EpisodeCharacter).where(EpisodeCharacter.episode_id == e.id))
    await session.execute(delete(Page).where(Page.episode_id == e.id))
    await session.execute(delete(Episode).where(Episode.id == e.id))
    await storage.remove_folders(files)
    return number


async def delete_series(session: AsyncSession, series: Series) -> dict:
    """Supprime une série entière : personnages, épisodes, pages, images, publications et leurs « j'aime ».
    Refusé tant qu'un épisode est en cours. Les crédits encore réservés sont rendus ; l'historique
    des crédits et des coûts IA est conservé (comptabilité)."""
    if any(e.status in RUNNING for e in series.episodes):
        raise HTTPException(409, "Un épisode est en cours de création : attendez qu'il se termine avant de supprimer la série.")
    ids = [e.id for e in series.episodes]
    for eid in ids:
        await usage.settle(session, series.owner_id, eid, await delivered_images(session, eid))
    if ids:
        pubs = select(Publication.id).where(Publication.episode_id.in_(ids))
        await session.execute(delete(Like).where(Like.publication_id.in_(pubs)))
        await session.execute(delete(ContestEntry).where(ContestEntry.publication_id.in_(pubs)))
        await session.execute(delete(Publication).where(Publication.episode_id.in_(ids)))
        await session.execute(delete(EpisodeCharacter).where(EpisodeCharacter.episode_id.in_(ids)))
        await session.execute(delete(Page).where(Page.episode_id.in_(ids)))
        await session.execute(delete(Episode).where(Episode.id.in_(ids)))
    await session.execute(delete(Character).where(Character.series_id == series.id))
    await session.execute(delete(Series).where(Series.id == series.id))
    await storage.remove_prefix(f"series/{series.id}")
    return {"deleted": True, "episodes": len(ids), "title": series.title}


@router.delete("/series/{series_id}")
async def remove_series(series_id: str, user: User = Depends(verified_user), session: AsyncSession = Depends(get_session)):
    """L'auteur supprime toute une histoire, définitivement."""
    series = await owned_series(session, user, series_id)
    res = await delete_series(session, series)
    await session.commit()
    return res


@router.delete("/episodes/{episode_id}")
async def remove_episode(episode_id: str, user: User = Depends(verified_user), session: AsyncSession = Depends(get_session)):
    """L'auteur efface un épisode abandonné pour repartir de zéro."""
    e = await owned_episode(session, user, episode_id)
    series_id = e.series_id
    await delete_episode(session, e)
    await session.commit()
    return {"deleted": True, "series_id": series_id}


@router.post("/episodes/{episode_id}/abandon")
async def abandon(episode_id: str, user: User = Depends(verified_user), session: AsyncSession = Depends(get_session)):
    """L'auteur abandonne un épisode bloqué pour pouvoir lancer le suivant."""
    e = await owned_episode(session, user, episode_id)
    await abandon_episode(session, e)
    await session.commit()
    return {"id": e.id, "status": e.status}


@router.post("/pages/{page_id}/redraw", status_code=202)
async def redraw(page_id: str, body: RedrawIn, user: User = Depends(verified_user), session: AsyncSession = Depends(get_session)):
    """Redessine une page avec une remarque de l'utilisateur (1 crédit, plans payants)."""
    page = await session.get(Page, page_id)
    if not page:
        raise HTTPException(404, "Page introuvable.")
    e = await owned_episode(session, user, page.episode_id)
    plan, _ = await current_plan(session, user.id)
    if not plan.redraw:
        raise limit(f"Le redessin à la demande n'est pas inclus dans le plan {plan.name}.")
    if e.status in RUNNING or e.script is None:
        raise HTTPException(409, "L'épisode est encore en cours de génération.")
    await refuse_blocked(session, user, body.note)
    await budget.guard(session)
    try:
        await usage.reserve(session, user.id, e.id, 1)
    except usage.InsufficientCredits as err:
        raise HTTPException(402, {"code": "insufficient_credits", "message": str(err)}) from None
    await session.commit()
    await enqueue("redraw_page", page.id, body.note)
    return {"id": page.id, "status": "pending"}


@router.put("/pages/{page_id}/texts")
async def edit_texts(page_id: str, body: TextsIn, lang: str | None = Query(None, pattern="^(fr|en)$"),
                     user: User = Depends(verified_user), session: AsyncSession = Depends(get_session)):
    """Corrige le texte des bulles d'une page lettrée par MangaStudio. Gratuit : aucune image n'est redessinée.
    `lang` : corrige la traduction dans cette langue plutôt que la version d'origine."""
    page = await session.get(Page, page_id)
    if not page:
        raise HTTPException(404, "Page introuvable.")
    e = await owned_episode(session, user, page.episode_id)
    if not page.layout or not page.art_path or page.status != "done":
        raise HTTPException(409, "Le texte de cette page fait partie du dessin : il ne peut pas être modifié.")
    if e.status in RUNNING:
        raise HTTPException(409, "L'épisode est encore en cours de génération.")
    if lang == e.series.language:
        lang = None
    current = lettering.translated(page.layout, lang) if lang else None
    if lang and not current:
        raise HTTPException(404, "Cette page n'est pas traduite dans cette langue.")
    known = {b["id"] for b in page.layout.get("balloons", [])}
    texts = {k: " ".join(v.split()) for k, v in body.texts.items() if k in known}
    if any(not v for v in texts.values()):
        raise HTTPException(422, "Une bulle ne peut pas être vide.")
    if any(len(v) > lettering.MAX_TEXT for v in texts.values()):
        raise HTTPException(422, f"Une bulle contient au plus {lettering.MAX_TEXT} caractères.")
    joined = "\n".join(texts.values())
    await refuse_blocked(session, user, joined)
    refuse_protected(joined)
    art = await storage.load(page.art_path)
    where = f"series/{e.series.id}/{folder(e)}/page-{page.number}"
    if lang:
        merged = {**current["texts"], **texts}
        drawn = lettering.with_texts(lettering.base_layout(page.layout), merged)
        try:
            data, mime = await asyncio.to_thread(lettering.letter, art, drawn)
        except lettering.NotRaster:
            data, mime = art, "image/svg+xml"
        path = await storage.save(f"{where}-{lang}{int(current.get('version', 0)) + 1}", data, mime)
        page.layout = lettering.with_translation(page.layout, lang, merged, path)
        await session.commit()
        return {"id": page.id, "url": storage.url(path), "texts": lettering.translated_texts(page.layout, lang)}
    layout = lettering.with_texts(page.layout, texts)
    layout["version"] = int(page.layout.get("version", 0)) + 1
    try:
        data, mime = await asyncio.to_thread(lettering.letter, art, lettering.base_layout(layout))
    except lettering.NotRaster:
        data, mime = art, "image/svg+xml"
    page.image_path = await storage.save(f"{where}-t{layout['version']}", data, mime)
    page.layout = layout
    await session.commit()
    return {"id": page.id, "url": storage.url(page.image_path), "texts": lettering.texts_of(layout)}


@router.post("/episodes/{episode_id}/translate", status_code=202)
async def translate(episode_id: str, body: TranslateIn, user: User = Depends(verified_user), session: AsyncSession = Depends(get_session)):
    """Traduction en un clic d'un chapitre lettré par MangaStudio. Gratuite : seul le texte change, pas le dessin."""
    e = await owned_episode(session, user, episode_id)
    if e.lettering != "moteur":
        raise HTTPException(409, "Ce chapitre a son texte dans le dessin : seuls les chapitres aux bulles posées par MangaStudio se traduisent.")
    if e.status != "done":
        raise HTTPException(409, "Le chapitre n'est pas terminé.")
    if body.language == e.series.language:
        raise HTTPException(422, "Le chapitre est déjà dans cette langue.")
    if (e.translations or {}).get(body.language, {}).get("status") == "pending":
        raise HTTPException(409, "Une traduction de ce chapitre est déjà en cours.")
    await budget.guard(session)
    e.translations = {**(e.translations or {}), body.language: {"status": "pending", "error": ""}}
    await session.commit()
    await enqueue("translate_episode", e.id, body.language)
    return {"id": e.id, "translations": e.translations}
