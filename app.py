from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import quote_plus

import uvicorn
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles

from config import get_settings
from database.db import init_db
from routers import api, pages
from security.auth import AuthRedirectException
from security.middleware import SecurityHeadersMiddleware

BASE_DIR = Path(__file__).resolve().parent
settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.parsed_cors_origins,
    allow_origin_regex=(
        None
        if settings.is_production
        else r"^https?://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$"
    ),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-CSRF-Token"],
)
app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")


@app.exception_handler(AuthRedirectException)
async def handle_auth_redirect(_request: Request, exc: AuthRedirectException):
    next_q = quote_plus(exc.next_url or "/dashboard")
    return RedirectResponse(
        url=f"/login?next={next_q}",
        status_code=status.HTTP_303_SEE_OTHER,
    )


app.include_router(api.router)
app.include_router(pages.router)


if __name__ == "__main__":
    uvicorn.run("app:app", host="127.0.0.1", port=5001, reload=True)
