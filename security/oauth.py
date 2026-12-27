import hmac
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import urlencode

import httpx
import jwt
from fastapi import HTTPException, Response, status

from config import get_settings

OAUTH_STATE_COOKIE = "finamo_oauth_state"
SUPPORTED_OAUTH_PROVIDERS = ("google", "github")


def is_provider_configured(provider: str) -> bool:
    settings = get_settings()
    if provider == "google":
        return settings.google_oauth_enabled
    if provider == "github":
        return settings.github_oauth_enabled
    return False


def create_oauth_state(provider: str) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload = {
        "purpose": "oauth_state",
        "provider": provider,
        "nonce": secrets.token_urlsafe(16),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=10)).timestamp()),
    }
    return jwt.encode(payload, settings.secret_key, algorithm=settings.jwt_algorithm)


def set_oauth_state_cookie(response: Response, state_token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=OAUTH_STATE_COOKIE,
        value=state_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        max_age=600,
        path="/",
    )


def clear_oauth_state_cookie(response: Response) -> None:
    response.delete_cookie(key=OAUTH_STATE_COOKIE, path="/")


def verify_oauth_state(
    provider: str,
    state_query: str | None,
    state_cookie: str | None,
) -> bool:
    if not state_query or not state_cookie:
        return False
    if not hmac.compare_digest(state_query, state_cookie):
        return False
    settings = get_settings()
    try:
        payload = jwt.decode(
            state_query,
            settings.secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        return payload.get("purpose") == "oauth_state" and payload.get("provider") == provider
    except jwt.PyJWTError:
        return False


def build_authorization_url(provider: str, redirect_uri: str, state: str) -> str:
    settings = get_settings()
    if provider == "google":
        if not settings.google_oauth_enabled:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Google OAuth 2.0 is not configured yet (set GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET).",
            )
        params = {
            "client_id": settings.google_client_id,
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "scope": "openid email profile",
            "state": state,
            "access_type": "online",
            "prompt": "select_account",
        }
        return f"https://accounts.google.com/o/oauth2/v2/auth?{urlencode(params)}"

    if provider == "github":
        if not settings.github_oauth_enabled:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="GitHub OAuth 2.0 is not configured yet (set GITHUB_CLIENT_ID & GITHUB_CLIENT_SECRET).",
            )
        params = {
            "client_id": settings.github_client_id,
            "redirect_uri": redirect_uri,
            "scope": "read:user user:email",
            "state": state,
        }
        return f"https://github.com/login/oauth/authorize?{urlencode(params)}"

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unsupported OAuth provider.")


async def exchange_code_for_profile(
    provider: str,
    code: str,
    redirect_uri: str,
) -> dict[str, Any]:
    """Exchanges an OAuth 2.0 authorization code for a normalized profile dict."""
    settings = get_settings()

    async with httpx.AsyncClient(timeout=12.0) as client:
        if provider == "google":
            token_res = await client.post(
                "https://oauth2.googleapis.com/token",
                data={
                    "code": code,
                    "client_id": settings.google_client_id,
                    "client_secret": settings.google_client_secret,
                    "redirect_uri": redirect_uri,
                    "grant_type": "authorization_code",
                },
            )
            if token_res.status_code != 200:
                raise HTTPException(status_code=400, detail="Google OAuth token exchange failed.")
            access_token = token_res.json().get("access_token")
            profile_res = await client.get(
                "https://openidconnect.googleapis.com/v1/userinfo",
                headers={"Authorization": f"Bearer {access_token}"},
            )
            if profile_res.status_code != 200:
                raise HTTPException(status_code=400, detail="Failed to fetch Google user profile.")
            info = profile_res.json()
            email = (info.get("email") or "").strip().lower()
            if not email:
                raise HTTPException(status_code=400, detail="Google account did not return an email.")
            return {
                "provider": "google",
                "oauth_sub": str(info.get("sub", "")),
                "email": email,
                "name": (info.get("name") or email.split("@")[0]).strip(),
            }

        if provider == "github":
            token_res = await client.post(
                "https://github.com/login/oauth/access_token",
                headers={"Accept": "application/json"},
                data={
                    "client_id": settings.github_client_id,
                    "client_secret": settings.github_client_secret,
                    "code": code,
                    "redirect_uri": redirect_uri,
                },
            )
            if token_res.status_code != 200:
                raise HTTPException(status_code=400, detail="GitHub OAuth token exchange failed.")
            access_token = token_res.json().get("access_token")
            if not access_token:
                raise HTTPException(status_code=400, detail="GitHub did not issue an access token.")
            auth_headers = {
                "Authorization": f"Bearer {access_token}",
                "Accept": "application/vnd.github+json",
            }
            user_res = await client.get("https://api.github.com/user", headers=auth_headers)
            if user_res.status_code != 200:
                raise HTTPException(status_code=400, detail="Failed to fetch GitHub user profile.")
            info = user_res.json()
            email = (info.get("email") or "").strip().lower()
            if not email:
                emails_res = await client.get("https://api.github.com/user/emails", headers=auth_headers)
                if emails_res.status_code == 200:
                    for item in emails_res.json():
                        if item.get("primary") and item.get("verified"):
                            email = str(item.get("email", "")).strip().lower()
                            break
            if not email:
                raise HTTPException(status_code=400, detail="No verified email found on GitHub account.")
            return {
                "provider": "github",
                "oauth_sub": str(info.get("id", "")),
                "email": email,
                "name": (info.get("name") or info.get("login") or email.split("@")[0]).strip(),
            }

    raise HTTPException(status_code=404, detail="Unsupported OAuth provider.")
