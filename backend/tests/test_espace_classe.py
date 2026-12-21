"""Espace classe : comptes élèves sans e-mail, crédits donnés par l'enseignant, lecture de leurs épisodes,
modèles pédagogiques. Les élèves n'ont ni paiement, ni partage public, ni galerie, ni concours."""
from sqlalchemy import select

from app import usage
from app.db import SessionLocal
from app.models import User
from app.pipeline import prompts
from tests.test_admin import account
from tests.test_flow import wait_done


async def _credits(session, email):
    u = (await session.execute(select(User).where(User.email == email))).scalar_one()
    await usage.grant(session, u.id, 100, "pack", "test")
    await session.commit()


async def _eleve(client, ident, password):
    r = await client.post("/auth/login", json={"email": ident, "password": password})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


async def test_parcours_classe(client):
    prof = await account(client, "prof.classe@test.cm")
    async with SessionLocal() as s:
        await _credits(s, "prof.classe@test.cm")
    depart = (await client.get("/me", headers=prof)).json()["credits"]

    # Une classe exige l'accord des parents ou de l'établissement.
    assert (await client.post("/classes", headers=prof, json={"name": "6e B"})).status_code == 422
    r = await client.post("/classes", headers=prof, json={"name": "6e B", "school": "Lycée de Mvog-Ada", "consent": True})
    assert r.status_code == 201, r.text
    cid, code = r.json()["id"], r.json()["code"]
    assert len(code) == 6

    r = await client.post(f"/classes/{cid}/students", headers=prof, json={"names": ["Awa Ngono", "Éric", "Awa Ngono"]})
    assert r.status_code == 201, r.text
    eleves = r.json()["students"]
    assert [e["username"] for e in eleves] == [f"awa.ngono.{code}", f"eric.{code}", f"awa.ngono2.{code}"]
    awa = eleves[0]

    # L'élève se connecte avec son identifiant seul, sans e-mail.
    h = await _eleve(client, awa["username"], awa["password"])
    me = (await client.get("/me", headers=h)).json()
    assert me["role"] == "eleve" and me["classroom"]["name"] == "6e B" and me["classroom"]["username"] == awa["username"]
    assert me["credits"] == 0

    # Pas de paiement, de partage public, de galerie ni de concours.
    r = await client.post("/billing/checkout", headers=h, json={"kind": "pack", "pack_id": "pack", "operator": "mtn", "phone": "677000000"})
    assert r.status_code == 403 and r.json()["detail"]["code"] == "student_account"

    # Crédits : pris sur le solde de l'enseignant.
    assert (await client.post(f"/classes/{cid}/credits", headers=prof, json={"amount": 200})).status_code == 402
    r = await client.post(f"/classes/{cid}/credits", headers=prof, json={"amount": 20, "student_ids": [awa["id"]]})
    assert r.status_code == 200, r.text
    assert r.json()["teacher_credits"] == depart - 20
    assert (await client.get("/me", headers=h)).json()["credits"] == 20

    # L'élève crée un conte ; l'enseignant le retrouve et le lit.
    r = await client.post("/series", headers=h, json={"premise": "Le lièvre et la tortue au marché de Mokolo.", "template": "conte", "style": "kodomo"})
    assert r.status_code == 201, r.text
    sid = r.json()["id"]
    assert r.json()["template"] == "conte"
    char = (await client.post(f"/series/{sid}/characters", headers=h, json={"name": "Lièvre"})).json()["id"]
    r = await client.post(f"/series/{sid}/episodes", headers=h, json={"page_count": 4, "character_ids": [char]})
    assert r.status_code in (200, 201, 202), r.text
    ep = await wait_done(client, h, r.json()["id"])
    assert ep["status"] == "done"
    assert (await client.post(f"/episodes/{ep['id']}/share", headers=h, json={"enabled": True})).status_code == 403
    assert (await client.post(f"/episodes/{ep['id']}/publication", headers=h, json={"accept_terms": True})).status_code == 403

    liste = (await client.get(f"/classes/{cid}/episodes", headers=prof)).json()
    assert [e["id"] for e in liste] == [ep["id"]] and liste[0]["student"] == "Awa Ngono" and liste[0]["template"] == "conte"
    lu = (await client.get(f"/episodes/{ep['id']}", headers=prof)).json()
    assert lu["readonly"] is True and len(lu["pages"]) == 4
    intrus = await account(client, "intrus.classe@test.cm")
    assert (await client.get(f"/episodes/{ep['id']}", headers=intrus)).status_code == 404
    assert (await client.get(f"/classes/{cid}", headers=intrus)).status_code == 404

    detail = (await client.get(f"/classes/{cid}", headers=prof)).json()
    ligne = next(x for x in detail["students_list"] if x["id"] == awa["id"])
    assert ligne["episodes_done"] == 1 and ligne["credits"] < 20

    # Mot de passe oublié : c'est l'enseignant qui en donne un nouveau.
    r = await client.post(f"/classes/{cid}/students/{awa['id']}/password", headers=prof)
    nouveau = r.json()["password"]
    assert (await client.post("/auth/login", json={"email": awa["username"], "password": awa["password"]})).status_code == 401
    assert (await client.get("/me", headers=h)).status_code == 401          # ancienne session fermée
    h = await _eleve(client, awa["username"], nouveau)

    # Fin d'activité : les crédits non utilisés reviennent, puis la classe est archivée.
    reste = (await client.get("/me", headers=h)).json()["credits"]
    r = await client.post(f"/classes/{cid}/credits/take-back", headers=prof)
    assert r.json()["returned"] == reste
    assert (await client.patch(f"/classes/{cid}", headers=prof, json={"archived": True})).status_code == 200
    assert (await client.post("/auth/login", json={"email": awa["username"], "password": nouveau})).status_code == 403

    # Un élève ne peut pas ouvrir de classe, et l'adresse réservée ne s'inscrit pas.
    assert (await client.post("/auth/register", json={"email": "x@eleves.mangastudio", "display_name": "X", "password": "motdepasse"})).status_code == 422


async def test_eleve_ne_cree_pas_de_classe(client):
    prof = await account(client, "prof2.classe@test.cm")
    cid = (await client.post("/classes", headers=prof, json={"name": "CM2", "consent": True})).json()["id"]
    eleve = (await client.post(f"/classes/{cid}/students", headers=prof, json={"names": ["Kai"]})).json()["students"][0]
    h = await _eleve(client, eleve["username"], eleve["password"])
    assert (await client.post("/classes", headers=h, json={"name": "Ma classe", "consent": True})).status_code == 403
    assert (await client.get(f"/classes/{cid}", headers=h)).status_code == 403


def test_consignes_des_modeles():
    base = {"premise": "p", "title": "", "setting": "", "style": "kodomo"}
    libre = prompts.story_context(base, [], [], "", 1, 4, 2)
    assert "Educational format" not in libre
    for modele, mot in (("conte", "moral"), ("biographie", "never invent"), ("sciences", "accurate"), ("histoire", "documented")):
        assert mot in prompts.story_context({**base, "template": modele}, [], [], "", 1, 4, 2)
