"""Espace classe : un enseignant crée des comptes élèves sans e-mail, leur donne des crédits
et lit leurs épisodes. Les élèves créent comme tout le monde, sans paiement, partage public,
galerie ni concours (security.adult_user)."""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app import classes, storage, usage
from app.db import get_session
from app.models import Classroom, Episode, Series, User
from app.schemas import ActiveIn, ClassCreditsIn, ClassIn, ClassPatch, StudentsIn
from app.security import adult_user, hash_password

router = APIRouter(tags=["classes"])


async def owned_class(session: AsyncSession, user: User, class_id: str) -> Classroom:
    c = await session.get(Classroom, class_id)
    if not c or c.owner_id != user.id:
        raise HTTPException(404, "Classe introuvable.")
    return c


async def _students(session: AsyncSession, class_id: str) -> list[User]:
    return list((await session.execute(
        select(User).where(User.classroom_id == class_id, User.role == "eleve").order_by(User.display_name)
    )).scalars().all())


async def _student(session: AsyncSession, c: Classroom, student_id: str) -> User:
    s = await session.get(User, student_id)
    if not s or s.classroom_id != c.id or s.role != "eleve":
        raise HTTPException(404, "Élève introuvable.")
    return s


def _class_out(c: Classroom, count: int) -> dict:
    return {"id": c.id, "name": c.name, "school": c.school, "code": c.code, "archived": c.archived,
            "students": count, "created_at": c.created_at.isoformat()}


@router.get("/classes")
async def list_classes(user: User = Depends(adult_user), session: AsyncSession = Depends(get_session)):
    rows = (await session.execute(select(Classroom).where(Classroom.owner_id == user.id).order_by(Classroom.created_at))).scalars().all()
    counts = dict((await session.execute(
        select(User.classroom_id, func.count()).where(User.classroom_id.in_([c.id for c in rows]), User.role == "eleve")
        .group_by(User.classroom_id))).all()) if rows else {}
    return [_class_out(c, counts.get(c.id, 0)) for c in rows]


@router.post("/classes", status_code=201)
async def create_class(body: ClassIn, user: User = Depends(adult_user), session: AsyncSession = Depends(get_session)):
    if not body.consent:
        raise HTTPException(422, "Confirmez avoir l'accord des parents ou de l'établissement pour créer des comptes élèves.")
    active = (await session.execute(select(func.count()).where(
        Classroom.owner_id == user.id, Classroom.archived.is_(False)))).scalar_one()
    if active >= classes.MAX_CLASSES:
        raise HTTPException(409, f"Vous avez déjà {classes.MAX_CLASSES} classes actives : archivez-en une d'abord.")
    code = classes.code_classe()
    while (await session.execute(select(Classroom.id).where(Classroom.code == code))).first():
        code = classes.code_classe()
    c = Classroom(owner_id=user.id, name=body.name.strip(), school=body.school.strip(), code=code,
                  consent_at=datetime.now(timezone.utc))
    session.add(c)
    await session.commit()
    return _class_out(c, 0)


@router.get("/classes/{class_id}")
async def get_class(class_id: str, user: User = Depends(adult_user), session: AsyncSession = Depends(get_session)):
    c = await owned_class(session, user, class_id)
    students = await _students(session, c.id)
    ids = [s.id for s in students]
    done = dict((await session.execute(
        select(Series.owner_id, func.count(Episode.id)).join(Episode, Episode.series_id == Series.id)
        .where(Series.owner_id.in_(ids), Episode.status == "done").group_by(Series.owner_id))).all()) if ids else {}
    out = _class_out(c, len(students))
    out["teacher_credits"] = await usage.balance(session, user.id)
    out["students_list"] = [{
        "id": s.id, "display_name": s.display_name, "username": classes.identifiant_de(s.email),
        "credits": await usage.balance(session, s.id), "episodes_done": done.get(s.id, 0), "active": s.is_active,
    } for s in students]
    return out


@router.patch("/classes/{class_id}")
async def update_class(class_id: str, body: ClassPatch, user: User = Depends(adult_user), session: AsyncSession = Depends(get_session)):
    c = await owned_class(session, user, class_id)
    if body.name is not None:
        c.name = body.name.strip()
    if body.school is not None:
        c.school = body.school.strip()
    if body.archived is not None:
        c.archived = body.archived
        # Une classe archivée : ses élèves ne peuvent plus se connecter, leurs épisodes restent lisibles par l'enseignant.
        for s in await _students(session, c.id):
            s.is_active = not body.archived
    await session.commit()
    return _class_out(c, len(await _students(session, c.id)))


@router.post("/classes/{class_id}/students", status_code=201)
async def add_students(class_id: str, body: StudentsIn, user: User = Depends(adult_user), session: AsyncSession = Depends(get_session)):
    """Crée les comptes élèves. Les mots de passe ne sont montrés qu'ici : à imprimer ou à noter."""
    c = await owned_class(session, user, class_id)
    if c.archived:
        raise HTTPException(409, "Cette classe est archivée.")
    names = [" ".join(n.split())[:40] for n in body.names if n.strip()]
    if not names:
        raise HTTPException(422, "Indiquez au moins un prénom.")
    if len(await _students(session, c.id)) + len(names) > classes.MAX_ELEVES:
        raise HTTPException(409, f"Une classe compte au plus {classes.MAX_ELEVES} élèves.")
    created = []
    for name in names:
        base, n = classes.base_identifiant(name), 1
        ident = f"{base}.{c.code}"
        while (await session.execute(select(User.id).where(User.email == classes.email_eleve(ident)))).first():
            n += 1
            ident = f"{base}{n}.{c.code}"
        password = classes.mot_de_passe()
        s = User(email=classes.email_eleve(ident), display_name=name, password_hash=hash_password(password),
                 email_verified=True, role="eleve", classroom_id=c.id, locale=user.locale)
        session.add(s)
        await session.flush()
        created.append({"id": s.id, "display_name": name, "username": ident, "password": password})
    await session.commit()
    return {"students": created}


@router.post("/classes/{class_id}/students/{student_id}/password")
async def reset_student_password(class_id: str, student_id: str, user: User = Depends(adult_user), session: AsyncSession = Depends(get_session)):
    c = await owned_class(session, user, class_id)
    s = await _student(session, c, student_id)
    password = classes.mot_de_passe()
    s.password_hash = hash_password(password)
    s.session_version += 1          # les sessions ouvertes avec l'ancien mot de passe sont fermées
    await session.commit()
    return {"id": s.id, "username": classes.identifiant_de(s.email), "password": password}


@router.post("/classes/{class_id}/students/{student_id}/active")
async def set_student_active(class_id: str, student_id: str, body: ActiveIn, user: User = Depends(adult_user), session: AsyncSession = Depends(get_session)):
    c = await owned_class(session, user, class_id)
    s = await _student(session, c, student_id)
    s.is_active = body.active
    await session.commit()
    return {"id": s.id, "active": s.is_active}


@router.post("/classes/{class_id}/credits")
async def give_credits(class_id: str, body: ClassCreditsIn, user: User = Depends(adult_user), session: AsyncSession = Depends(get_session)):
    """Donne des crédits pris sur le solde de l'enseignant, à chaque élève choisi (ou à toute la classe)."""
    c = await owned_class(session, user, class_id)
    students = [s for s in await _students(session, c.id) if s.is_active]
    if body.student_ids:
        wanted = set(body.student_ids)
        students = [s for s in students if s.id in wanted]
    if not students:
        raise HTTPException(422, "Aucun élève actif à créditer.")
    total = body.amount * len(students)
    have = await usage.balance(session, user.id)
    if have < total:
        raise HTTPException(402, {"code": "insufficient_credits",
                                  "message": f"Il faut {total} crédits pour donner {body.amount} crédits à {len(students)} élève(s) ; vous en avez {have}."})
    for s in students:
        await usage.transfer(session, user.id, s.id, body.amount, f"classe {c.name}")
    await session.commit()
    return {"given": total, "students": len(students), "teacher_credits": await usage.balance(session, user.id)}


@router.post("/classes/{class_id}/credits/take-back")
async def take_back_credits(class_id: str, user: User = Depends(adult_user), session: AsyncSession = Depends(get_session)):
    """Fin d'activité : les crédits non utilisés des élèves reviennent à l'enseignant."""
    c = await owned_class(session, user, class_id)
    back = 0
    for s in await _students(session, c.id):
        back += await usage.take_back(session, s.id, user.id, f"retour classe {c.name}")
    await session.commit()
    return {"returned": back, "teacher_credits": await usage.balance(session, user.id)}


@router.get("/classes/{class_id}/episodes")
async def class_episodes(class_id: str, user: User = Depends(adult_user), session: AsyncSession = Depends(get_session)):
    """Les épisodes des élèves, du plus récent au plus ancien : l'enseignant les ouvre en lecture."""
    c = await owned_class(session, user, class_id)
    rows = (await session.execute(
        select(Episode, Series, User).join(Series, Episode.series_id == Series.id).join(User, Series.owner_id == User.id)
        .where(User.classroom_id == c.id, User.role == "eleve").order_by(Episode.created_at.desc()).limit(300)
    )).all()
    return [{"id": e.id, "number": e.number, "title": e.title, "status": e.status, "page_count": e.page_count,
             "series_title": s.title, "template": s.template, "student": u.display_name, "student_id": u.id,
             "cover_url": storage.url(s.cover_path), "created_at": e.created_at.isoformat()} for e, s, u in rows]


async def teacher_can_read(session: AsyncSession, user: User, episode_id: str) -> bool:
    """Vrai si l'épisode appartient à un élève d'une classe de cet enseignant."""
    owner_class = (await session.execute(
        select(User.classroom_id).join(Series, Series.owner_id == User.id).join(Episode, Episode.series_id == Series.id)
        .where(Episode.id == episode_id, User.role == "eleve"))).scalar_one_or_none()
    if not owner_class:
        return False
    c = await session.get(Classroom, owner_class)
    return bool(c and c.owner_id == user.id)
