"""Moteur de bulles : rendu, placement, bêta par compte, édition des textes, comparaison des coûts.
Le mode historique (« ia ») ne doit pas bouger."""
import asyncio
import io

from PIL import Image, ImageChops, ImageDraw

from app import lettering, storage
from app.db import SessionLocal
from app.models import Page
from app.providers.base import ImageResult
from tests.test_admin import account, admin  # noqa: F401  (fixture)
from tests.test_flow import wait_done

PAGE = {"panels": [
    {"size": "wide", "shot": "ville", "characters": [], "sfx": "",
     "lines": [{"speaker": "narrator", "text": "Douala, 23 h.", "kind": "caption"}]},
    {"size": "square", "shot": "regard", "characters": ["awa"], "sfx": "",
     "lines": [{"speaker": "awa", "text": "Tu as entendu ça ?", "kind": "thought"}]},
    {"size": "square", "shot": "masque", "characters": [], "sfx": "", "lines": []},
    {"size": "wide", "shot": "course", "characters": ["awa"], "sfx": "ZAAP",
     "lines": [{"speaker": "awa", "text": "Qui m'appelle ? Montre-toi !", "kind": "shout"},
               {"speaker": "awa", "text": "Je n'ai pas peur.", "kind": "speech"}]},
]}


def planche() -> bytes:
    """Une planche de 4 cases (gouttières blanches, une en biais), sans texte."""
    img = Image.new("RGB", (1024, 1536), "white")
    d = ImageDraw.Draw(img)
    d.rectangle([30, 30, 994, 500], fill=(43, 58, 140), outline="black", width=8)
    d.polygon([(30, 540), (520, 540), (470, 1000), (30, 1000)], fill=(240, 240, 240), outline="black", width=8)
    d.polygon([(560, 540), (994, 540), (994, 1000), (510, 1000)], fill=(20, 17, 15), outline="black", width=8)
    d.rectangle([30, 1040, 994, 1506], fill=(255, 200, 61), outline="black", width=8)
    out = io.BytesIO()
    img.save(out, "PNG")
    return out.getvalue()


def test_reperage_des_cases_et_repli():
    lay = lettering.fallback_layout(PAGE, planche())
    assert lay["source"] == "fallback" and len(lay["panels"]) == 4
    assert [b["id"] for b in lay["balloons"]] == ["p1l1", "p2l1", "p4l1", "p4l2"]
    # Chaque bulle est dans sa case.
    for b in lay["balloons"]:
        x0, y0, x1, y1 = lay["panels"][b["panel"]]
        assert x0 <= b["area"][0] < b["area"][2] <= x1 + 1e-9 and y0 <= b["area"][1] < b["area"][3] <= y1 + 1e-9
    # Image illisible (SVG du fournisseur factice) : bandes égales, jamais d'erreur.
    assert len(lettering.fallback_layout(PAGE, b"<svg/>")["panels"]) == 4


def test_reponse_du_modele_verifiee():
    raw = {"panels": [{"x0": 30, "y0": 20, "x1": 970, "y1": 325}, {"x0": 30, "y0": 350, "x1": 500, "y1": 650},
                      {"x0": 500, "y0": 350, "x1": 970, "y1": 650}, {"x0": 30, "y0": 680, "x1": 970, "y1": 980}],
           "balloons": [{"id": "p1l1", "area": {"x0": 40, "y0": 30, "x1": 500, "y1": 120}, "head": {"x": 0, "y": 0}, "found": False},
                        {"id": "p2l1", "area": {"x0": 60, "y0": 360, "x1": 900, "y1": 420}, "head": {"x": 250, "y": 500}, "found": True},
                        {"id": "p4l1", "area": {"x0": 50, "y0": 690, "x1": 500, "y1": 780}, "head": {"x": 700, "y": 800}, "found": True},
                        {"id": "p4l2", "area": {"x0": 500, "y0": 690, "x1": 960, "y1": 780}, "head": {"x": 5000, "y": 800}, "found": True}]}
    lay = lettering.normalise_layout(raw, PAGE)
    assert lay["source"] == "model"
    p2 = lay["balloons"][1]
    assert p2["area"][2] <= 0.5 + 1e-9                    # zone ramenée dans sa case
    assert lay["balloons"][0]["head"] is None             # récitatif : pas de queue
    assert lay["balloons"][3]["head"] is None             # tête hors de la case : ignorée
    # Une bulle manquante ou trop peu de cases : réponse rejetée, on passera au repli.
    assert lettering.normalise_layout({**raw, "balloons": raw["balloons"][:2]}, PAGE) is None
    assert lettering.normalise_layout({**raw, "panels": raw["panels"][:2]}, PAGE) is None


def test_rendu_des_bulles():
    art = planche()
    lay = lettering.fallback_layout(PAGE, art)
    data, mime = lettering.letter(art, lay)
    img = Image.open(io.BytesIO(data))
    assert mime == "image/png" and img.size == (1024, 1536)
    before = Image.open(io.BytesIO(art)).convert("RGB")
    diff = ImageChops.difference(before, img.convert("RGB")).convert("L").point(lambda v: 255 if v else 0).histogram()[255]
    assert diff > 20000                                   # les quatre bulles sont posées
    # Texte modifié : seule la mise en page change, le dessin reste le même.
    lay2 = lettering.with_texts(lay, {"p2l1": "Silence…"})
    assert [b["text"] for b in lay2["balloons"]][1] == "Silence…" and lay["balloons"][1]["text"] == "Tu as entendu ça ?"
    assert lettering.letter(art, lay2)[0] != data


async def _png_draw(self, *, model, prompt, references, size="1024x1536"):
    w, h = (int(v) for v in size.split("x"))
    img = Image.new("RGB", (w, h), (250, 248, 240))
    out = io.BytesIO()
    img.save(out, "PNG")
    return ImageResult(out.getvalue(), "image/png")


async def _episode(client, h):
    sid = (await client.post("/series", headers=h, json={"premise": "Une lycéenne de Douala entend un masque lui parler."})).json()["id"]
    cid = (await client.post(f"/series/{sid}/characters", headers=h, json={"name": "Awa"})).json()["id"]
    r = await client.post(f"/series/{sid}/episodes", headers=h, json={"page_count": 4, "character_ids": [cid]})
    assert r.status_code in (200, 201, 202), r.text
    ep = await wait_done(client, h, r.json()["id"])
    assert ep["status"] == "done", ep.get("error")
    return ep


async def test_mode_historique_inchange(client):
    h = await account(client, "classique@test.cm")
    ep = await _episode(client, h)
    assert ep["lettering"] == "ia" and all(p["texts"] == [] for p in ep["pages"])
    async with SessionLocal() as s:
        page = await s.get(Page, ep["pages"][0]["id"])
        assert page.art_path is None and page.layout is None
    r = await client.put(f"/pages/{ep['pages'][0]['id']}/texts", headers=h, json={"texts": {"p1l1": "Bonjour"}})
    assert r.status_code == 409


async def test_beta_moteur_de_bulles(client, admin, monkeypatch):  # noqa: F811
    monkeypatch.setattr("app.providers.fake.FakeImage.draw", _png_draw)
    h = await account(client, "beta.bulles@test.cm")
    me = (await client.get("/me", headers=h)).json()
    # Seul un administrateur ouvre la bêta, compte par compte.
    assert (await client.post(f"/admin/users/{me['id']}/beta-lettering", headers=h, json={"enabled": True})).status_code == 403
    r = await client.post(f"/admin/users/{me['id']}/beta-lettering", headers=admin, json={"enabled": True})
    assert r.json() == {"beta_lettering": True}
    assert (await client.get(f"/admin/users/{me['id']}", headers=admin)).json()["beta_lettering"] is True

    ep = await _episode(client, h)
    assert ep["lettering"] == "moteur"
    page = ep["pages"][0]
    assert page["texts"] and page["texts"][0]["id"] == "p1l1"
    async with SessionLocal() as s:
        row = await s.get(Page, page["id"])
        assert row.art_path and row.layout and row.image_path != row.art_path
        art, lettered = await storage.load(row.art_path), await storage.load(row.image_path)
        assert art != lettered                         # les bulles sont posées sur la planche
    stages = {s["stage"] for s in ep["usage"]["stages"]}
    assert "lettering" in stages                       # le placement est compté dans l'usage

    # Correction du texte : gratuite, nouvelle image, dessin conservé.
    first = page["texts"][0]["id"]
    credits = (await client.get("/me", headers=h)).json()["credits"]
    r = await client.put(f"/pages/{page['id']}/texts", headers=h, json={"texts": {first: "  Ça   marche !  "}})
    assert r.status_code == 200, r.text
    assert r.json()["texts"][0]["text"] == "Ça marche !" and r.json()["url"] != page["url"]
    assert (await client.get("/me", headers=h)).json()["credits"] == credits
    async with SessionLocal() as s:
        row = await s.get(Page, page["id"])
        assert await storage.load(row.art_path) == art and row.layout["version"] == 1
    assert (await client.put(f"/pages/{page['id']}/texts", headers=h, json={"texts": {first: "   "}})).status_code == 422
    assert (await client.put(f"/pages/{page['id']}/texts", headers=h, json={"texts": {first: "x" * 200}})).status_code == 422
    r = await client.put(f"/pages/{page['id']}/texts", headers=h, json={"texts": {first: "Naruto arrive"}})
    assert r.status_code == 422 and r.json()["detail"]["code"] == "protected_character"
    # Personne d'autre ne peut modifier ces textes.
    autre = await account(client, "autre.bulles@test.cm")
    assert (await client.put(f"/pages/{page['id']}/texts", headers=autre, json={"texts": {first: "Coucou"}})).status_code == 404

    # Comparaison des deux modes pour l'administrateur.
    c = (await client.get("/admin/lettering", headers=admin)).json()
    assert c["engine"] == "beta" and c["modes"]["moteur"]["pages"] >= 4 and c["modes"]["moteur"]["edited_pages"] >= 1
    assert c["modes"]["ia"]["episodes"] >= 0

    # Bêta coupée : les épisodes suivants reviennent au mode historique.
    await client.post(f"/admin/users/{me['id']}/beta-lettering", headers=admin, json={"enabled": False})
    assert (await _episode(client, h))["lettering"] == "ia"


async def test_reglage_global(client, monkeypatch):
    from app.config import get_settings
    monkeypatch.setattr(get_settings(), "lettering_engine", "all")
    h = await account(client, "pour.tous@test.cm")
    assert (await _episode(client, h))["lettering"] == "moteur"
    monkeypatch.setattr(get_settings(), "lettering_engine", "off")
    assert (await _episode(client, h))["lettering"] == "ia"


async def _translated(client, h, eid, lang):
    for _ in range(200):
        ep = (await client.get(f"/episodes/{eid}", headers=h)).json()
        if ep["translations"].get(lang, {}).get("status") in ("done", "failed"):
            return ep
        await asyncio.sleep(0.05)
    raise AssertionError("traduction jamais terminée")


async def test_traduction_en_un_clic(client, monkeypatch):
    from app.config import get_settings
    from app.providers.base import TextResult, Usage
    from app.providers.fake import FakeText
    original = FakeText.json

    async def traducteur(self, **kw):
        if kw["schema_name"] != "translation":
            return await original(self, **kw)
        ids = kw["schema"]["properties"]["lines"]["items"]["properties"]["id"]["enum"]
        return TextResult({"lines": [{"id": i, "text": f"Hello number {n}!"} for n, i in enumerate(ids)]}, Usage(input_tokens=100, output_tokens=40))

    monkeypatch.setattr(FakeText, "json", traducteur)
    monkeypatch.setattr("app.providers.fake.FakeImage.draw", _png_draw)
    monkeypatch.setattr(get_settings(), "lettering_engine", "all")
    h = await account(client, "traduction@test.cm")
    ep = await _episode(client, h)
    eid = ep["id"]
    assert ep["language"] == "fr" and ep["translations"] == {}
    assert (await client.post(f"/episodes/{eid}/translate", headers=h, json={"language": "fr"})).status_code == 422
    assert (await client.post(f"/episodes/{eid}/translate", headers=h, json={"language": "de"})).status_code == 422
    r = await client.post(f"/episodes/{eid}/translate", headers=h, json={"language": "en"})
    assert r.status_code == 202, r.text
    ep = await _translated(client, h, eid, "en")
    assert ep["translations"]["en"]["status"] == "done", ep["translations"]
    p = ep["pages"][0]
    en = p["translations"]["en"]
    assert en["url"] and en["url"] != p["url"] and len(en["texts"]) == len(p["texts"])
    assert en["texts"][0]["text"].startswith("Hello number")
    assert "translation" in {s["stage"] for s in ep["usage"]["stages"]}
    async with SessionLocal() as s:
        row = await s.get(Page, p["id"])
        assert await storage.load(row.image_path) != await storage.load(row.layout["translations"]["en"]["path"])

    # Correction de la version anglaise seulement ; l'original ne bouge pas.
    first = en["texts"][0]["id"]
    r = await client.put(f"/pages/{p['id']}/texts?lang=en", headers=h, json={"texts": {first: "Did you hear that?"}})
    assert r.status_code == 200, r.text
    ep2 = (await client.get(f"/episodes/{eid}", headers=h)).json()
    assert ep2["pages"][0]["translations"]["en"]["texts"][0]["text"] == "Did you hear that?"
    assert ep2["pages"][0]["texts"] == p["texts"] and ep2["pages"][0]["url"] == p["url"]

    # Lien public : choix de la langue ; PDF dans la langue demandée.
    url = (await client.post(f"/episodes/{eid}/share", json={"enabled": True}, headers=h)).json()["url"]
    token = url.rsplit("/", 1)[-1]
    fr_page = (await client.get(f"/lire/{token}")).text
    en_page = (await client.get(f"/lire/{token}?lang=en")).text
    assert 'lang="fr"' in fr_page and "Lire en" in fr_page and "?lang=en" in fr_page
    assert 'lang="en"' in en_page and ep2["pages"][0]["translations"]["en"]["url"] in en_page
    r = await client.get(f"/episodes/{eid}/pdf?lang=en", headers=h)
    assert r.status_code == 200 and r.content[:5] == b"%PDF-"


async def test_traduction_reservee_au_moteur(client):
    h = await account(client, "pas.de.traduction@test.cm")
    ep = await _episode(client, h)
    r = await client.post(f"/episodes/{ep['id']}/translate", headers=h, json={"language": "en"})
    assert r.status_code == 409
