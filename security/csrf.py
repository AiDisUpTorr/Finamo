import hashlib
import hmac
import secrets

from fastapi import HTTPException, Request, Response, status

from config import get_settings
from security.auth import ACCESS_COOKIE_NAME, decode_access_token

CSRF_COOKIE_NAME = "finamo_csrf"


def _sign_nonce(nonce: str) -> str:
    secret = get_settings().secret_key.encode("utf-8")
    return hmac.new(secret, nonce.encode("utf-8"), hashlib.sha256).hexdigest()[:32]


def generate_signed_csrf_token() -> str:
    nonce = secrets.token_urlsafe(24)
    return f"{nonce}.{_sign_nonce(nonce)}"


def is_valid_signed_csrf_token(token: str | None) -> bool:
    if not token or "." not in token:
        return False
    nonce, sig = token.rsplit(".", 1)
    if not nonce or not sig:
        return False
    expected = _sign_nonce(nonce)
    return hmac.compare_digest(sig, expected)


def get_csrf_token(request: Request) -> str:
    """Returns the active CSRF token for template rendering and queues cookie creation if needed."""
    cached = getattr(request.state, "csrf_token", None)
    if cached:
        return cached

    # 1. Prefer CSRF claim inside active authenticated JWT cookie
    jwt_payload = getattr(request.state, "jwt_payload", None)
    if jwt_payload is None:
        cookie_jwt = request.cookies.get(ACCESS_COOKIE_NAME)
        if cookie_jwt:
            jwt_payload = decode_access_token(cookie_jwt)

    if jwt_payload and jwt_payload.get("csrf"):
        token = str(jwt_payload["csrf"])
        request.state.csrf_token = token
        return token

    # 2. Fall back to signed double-submit CSRF cookie for public forms (/login, /register, /)
    cookie_csrf = request.cookies.get(CSRF_COOKIE_NAME)
    if is_valid_signed_csrf_token(cookie_csrf):
        assert cookie_csrf is not None
        request.state.csrf_token = cookie_csrf
        return cookie_csrf

    # 3. Mint a fresh signed CSRF cookie to be attached by SecurityHeadersMiddleware
    fresh = generate_signed_csrf_token()
    request.state.csrf_token = fresh
    request.state.new_csrf_cookie = fresh
    return fresh


def set_csrf_cookie(response: Response, token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        max_age=60 * 60 * 12,
        path="/",
    )


def verify_csrf_token(request: Request, form_csrf_token: str | None = None) -> None:
    """Validates CSRF token against active JWT csrf claim or signed double-submit cookie."""
    # Pure Authorization: Bearer API clients do not use ambient browser cookies
    auth_header = request.headers.get("Authorization", "")
    if auth_header.lower().startswith("bearer "):
        return

    submitted = (form_csrf_token or request.headers.get("X-CSRF-Token") or "").strip()
    if not submitted:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Missing CSRF security token.",
        )

    # Check against JWT-bound CSRF claim
    cookie_jwt = request.cookies.get(ACCESS_COOKIE_NAME)
    if cookie_jwt:
        payload = decode_access_token(cookie_jwt)
        jwt_csrf = str(payload.get("csrf", "")) if payload else ""
        if jwt_csrf and hmac.compare_digest(submitted, jwt_csrf):
            return

    # Check against signed double-submit CSRF cookie
    cookie_csrf = request.cookies.get(CSRF_COOKIE_NAME, "")
    if is_valid_signed_csrf_token(cookie_csrf) and hmac.compare_digest(submitted, cookie_csrf):
        return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Invalid or expired CSRF security token.",
    )
