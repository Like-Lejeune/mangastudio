"""Espace classe : identifiants et mots de passe des comptes élèves.

Un élève n'a pas d'adresse e-mail. Son identifiant (« awa.k7m3x2 ») est rangé dans la colonne
email avec un domaine réservé qui ne reçoit jamais de courrier ; il se connecte avec l'identifiant seul."""
import re
import secrets
import unicodedata

DOMAINE = "eleves.mangastudio"
MAX_CLASSES = 5            # classes actives par enseignant
MAX_ELEVES = 45            # élèves par classe
MAX_CREDITS_ELEVE = 200    # plafond d'un don de crédits en une fois, par élève
_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"      # sans 0/o, 1/l/i : se recopie sans erreur


def code_classe() -> str:
    return "".join(secrets.choice(_ALPHABET) for _ in range(6))


def mot_de_passe() -> str:
    """Mot de passe facile à recopier depuis une carte imprimée (ex. « mango-47-kite »)."""
    mots = ["mango", "baobab", "lion", "soleil", "pirogue", "tam-tam", "zebre", "kola", "manga", "fleuve", "etoile", "plume"]
    return f"{secrets.choice(mots)}-{secrets.randbelow(90) + 10}-{secrets.choice(_ALPHABET)}{secrets.choice(_ALPHABET)}{secrets.choice(_ALPHABET)}"


def base_identifiant(prenom: str) -> str:
    """« Awa Ngono » → « awa.ngono » (sans accents ni espaces, 20 caractères au plus)."""
    s = unicodedata.normalize("NFKD", prenom).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z0-9]+", ".", s).strip(".")[:20].strip(".")
    return s or "eleve"


def email_eleve(identifiant: str) -> str:
    return f"{identifiant}@{DOMAINE}"


def identifiant_de(email: str) -> str | None:
    return email[: -len(DOMAINE) - 1] if email.endswith("@" + DOMAINE) else None


def connexion_vers_email(saisie: str) -> str:
    """Ce que tape la personne à la connexion : une adresse e-mail, ou l'identifiant d'un élève."""
    saisie = saisie.strip().lower()
    return saisie if "@" in saisie else email_eleve(saisie)
