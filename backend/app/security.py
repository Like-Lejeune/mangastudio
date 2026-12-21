"""Mots de passe (scrypt), jetons JWT, dépendances d'authentification."""
import base64
import hashlib
import hmac
import os
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.db import get_session
from app.models import User

TOKEN_DAYS = 14
_bearer = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
    return f"{base64.b64encode(salt).decode()}${base64.b64encode(digest).decode()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt_b64, digest_b64 = stored.split("$")
        digest = hashlib.scrypt(password.encode(), salt=base64.b64decode(salt_b64), n=2**14, r=8, p=1)
        return hmac.compare_digest(digest, base64.b64decode(digest_b64))
    except ValueError:
        return False


def create_token(user_id: str, version: int = 0) -> str:
    exp = datetime.now(timezone.utc) + timedelta(days=TOKEN_DAYS)
    return jwt.encode({"sub": user_id, "v": version, "exp": exp}, get_settings().secret_key, algorithm="HS256")


async def current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(_bearer),
    session: AsyncSession = Depends(get_session),
) -> User:
    if not creds:
        raise HTTPException(401, "Connexion requise.")
    try:
        payload = jwt.decode(creds.credentials, get_settings().secret_key, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Session expirée, reconnectez-vous.") from None
    user = await session.get(User, payload["sub"])
    if not user:
        raise HTTPException(401, "Compte introuvable.")
    if payload.get("v", 0) != user.session_version:
        raise HTTPException(401, "Votre mot de passe a changé : reconnectez-vous.")
    if not user.is_active:
        raise HTTPException(403, {"code": "account_suspended", "message": "Ce compte est suspendu. Contactez le support."})
    return user


async def verified_user(user: User = Depends(current_user)) -> User:
    """Tout ce qui coûte (séries, épisodes, paiements, avis) exige une adresse vérifiée."""
    if not user.email_verified:
        raise HTTPException(403, {"code": "email_unverified", "message": "Confirmez d'abord votre adresse e-mail avec le code reçu."})
    return user


async def adult_user(user: User = Depends(verified_user)) -> User:
    """Paiement, partage public, galerie, concours : pas pour les comptes élèves (l'enseignant s'en charge)."""
    if user.role == "eleve":
        raise HTTPException(403, {"code": "student_account", "message": "Les comptes élèves n'ont pas accès à cette fonction : demandez à votre enseignant."})
    return user


async def admin_user(user: User = Depends(current_user)) -> User:
    if not user.is_admin:
        raise HTTPException(403, "Réservé aux administrateurs.")
    return user


async def optional_user(
    creds: HTTPAuthorizationCredentials | None = Depends(_bearer),
    session: AsyncSession = Depends(get_session),
) -> User | None:
    """Pages publiques : le visiteur peut être connecté ou non (ex. savoir s'il a déjà aimé)."""
    if not creds:
        return None
    try:
        return await current_user(creds, session)
    except HTTPException:
        return None
