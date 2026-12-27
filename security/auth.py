import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from fastapi import Depends, HTTPException, Request, Response, status
from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from config import get_settings
from database.db import get_db
from database.models import User

ACCESS_COOKIE_NAME = "finamo_access_token"
_password_hasher = PasswordHash.recommended()


class AuthRedirectException(Exception):
    """Raised when an unauthenticated browser hits a protected SSR page."""

    def __init__(self, next_url: str = "/dashboard") -> None:
        self.next_url = next_url
        super().__init__(f"Authentication required for {next_url}")


def hash_password(plain_password: str) -> str:
    return _password_hasher.hash(plain_password)


def verify_password(plain_password: str, password_hash: str | None) -> bool:
    if not password_hash:
        return False
    try:
        return _password_hasher.verify(plain_password, password_hash)
    except Exception:
        return False


def create_access_token(
    user_id: int,
    email: str,
    csrf_token: str | None = None,
    expires_minutes: int | None = None,
) -> tuple[str, str]:
    """Creates a stateless signed JWT with an embedded CSRF claim. Returns (jwt_token, csrf_token)."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    ttl = expires_minutes if expires_minutes is not None else settings.access_token_expire_minutes
    bound_csrf = csrf_token or secrets.token_urlsafe(24)

    payload: dict[str, Any] = {
        "sub": str(user_id),
        "email": email,
        "csrf": bound_csrf,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=ttl)).timestamp()),
    }
    encoded = jwt.encode(payload, settings.secret_key, algorithm=settings.jwt_algorithm)
    return encoded, bound_csrf


def decode_access_token(token: str) -> dict[str, Any] | None:
    settings = get_settings()
    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        if not payload.get("sub"):
            return None
        return payload
    except jwt.PyJWTError:
        return None


def extract_token_from_request(request: Request) -> tuple[str | None, bool]:
    """Returns (token, is_bearer_header)."""
    auth_header = request.headers.get("Authorization", "")
    if auth_header.lower().startswith("bearer "):
        bearer_token = auth_header[7:].strip()
        if bearer_token:
            return bearer_token, True
    cookie_token = request.cookies.get(ACCESS_COOKIE_NAME)
    return cookie_token, False


def set_auth_cookie(response: Response, token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=ACCESS_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        max_age=settings.access_token_expire_minutes * 60,
        path="/",
    )


def clear_auth_cookie(response: Response) -> None:
    settings = get_settings()
    response.delete_cookie(
        key=ACCESS_COOKIE_NAME,
        path="/",
        secure=settings.cookie_secure,
        httponly=True,
        samesite="lax",
    )


def get_optional_user(
    request: Request,
    db: Session = Depends(get_db),
) -> User | None:
    token, is_bearer = extract_token_from_request(request)
    request.state.is_bearer_auth = is_bearer
    if not token:
        request.state.jwt_payload = None
        request.state.user = None
        return None

    payload = decode_access_token(token)
    if not payload:
        request.state.jwt_payload = None
        request.state.user = None
        return None

    try:
        user_id = int(payload["sub"])
    except (TypeError, ValueError):
        request.state.jwt_payload = None
        request.state.user = None
        return None

    user = db.get(User, user_id)
    request.state.jwt_payload = payload if user else None
    request.state.user = user
    return user


def get_current_user(
    request: Request,
    user: User | None = Depends(get_optional_user),
) -> User:
    if user is None:
        if request.url.path.startswith("/api/"):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required",
                headers={"WWW-Authenticate": "Bearer"},
            )
        raise AuthRedirectException(next_url=request.url.path)
    return user
