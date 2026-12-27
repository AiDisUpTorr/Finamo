from datetime import date
from pathlib import Path
from typing import Any
from urllib.parse import quote_plus

from fastapi import APIRouter, Depends, Form, HTTPException, Request, status
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session

from config import get_settings
from database.db import get_db
from database.models import (
    ASSET_CATEGORIES,
    EBI_BUCKETS,
    EXPENSE_CATEGORIES,
    LIABILITY_CATEGORIES,
    PAYMENT_METHODS,
    SUPPORTED_CURRENCIES,
    User,
)
from security.auth import (
    clear_auth_cookie,
    create_access_token,
    get_current_user,
    get_optional_user,
    set_auth_cookie,
)
from security.csrf import get_csrf_token, verify_csrf_token
from security.middleware import rate_limit_auth
from security.oauth import (
    OAUTH_STATE_COOKIE,
    SUPPORTED_OAUTH_PROVIDERS,
    build_authorization_url,
    clear_oauth_state_cookie,
    create_oauth_state,
    exchange_code_for_profile,
    is_provider_configured,
    set_oauth_state_cookie,
    verify_oauth_state,
)
from services import ServiceValidationError
from services.auth_service import (
    authenticate_user,
    change_user_password,
    get_or_create_oauth_user,
    register_user,
    update_user_profile,
)
from services.budget_service import delete_budget, get_budget_status_list, upsert_budget
from services.expense_service import (
    create_expense,
    current_month_key,
    delete_expense,
    get_user_expense,
    list_expenses,
    summarize_month_expenses,
    update_expense,
    validate_month_key,
)
from services.wealth_service import (
    create_wealth_item,
    delete_wealth_item,
    get_ebi_dashboard_summary,
    get_wealth_overview,
)

BASE_DIR = Path(__file__).resolve().parent.parent
TEMPLATES_DIR = BASE_DIR / "templates"
templates = Jinja2Templates(directory=TEMPLATES_DIR)

router = APIRouter()


def _safe_next_url(next_url: str | None, fallback: str = "/dashboard") -> str:
    if not next_url:
        return fallback
    cleaned = next_url.strip()
    if cleaned.startswith("/") and not cleaned.startswith("//"):
        return cleaned
    return fallback


def _render(
    request: Request,
    template_name: str,
    context: dict[str, Any] | None = None,
    status_code: int = 200,
) -> HTMLResponse:
    if not (TEMPLATES_DIR / template_name).exists():
        return RedirectResponse(url="/dashboard", status_code=status.HTTP_303_SEE_OTHER)  # type: ignore[return-value]
    settings = get_settings()
    base_ctx: dict[str, Any] = {
        "current_user": getattr(request.state, "user", None),
        "csrf_token": get_csrf_token(request),
        "google_oauth_enabled": settings.google_oauth_enabled,
        "github_oauth_enabled": settings.github_oauth_enabled,
        "today_iso": date.today().isoformat(),
        "current_month": current_month_key(),
    }
    if context:
        base_ctx.update(context)
    return templates.TemplateResponse(
        request,
        template_name,
        context=base_ctx,
        status_code=status_code,
    )


# ------------------------------------------------------------------ #
# Public Marketing & Legal Pages                                      #
# ------------------------------------------------------------------ #

@router.get("/", response_class=HTMLResponse, name="landing")
def landing(
    request: Request,
    _user: User | None = Depends(get_optional_user),
):
    return _render(request, "landing.html")


@router.get("/terms", response_class=HTMLResponse, name="terms")
def terms(
    request: Request,
    _user: User | None = Depends(get_optional_user),
):
    return _render(request, "terms.html")


@router.get("/privacy", response_class=HTMLResponse, name="privacy")
def privacy(
    request: Request,
    _user: User | None = Depends(get_optional_user),
):
    return _render(request, "privacy.html")


# ------------------------------------------------------------------ #
# Authentication & OAuth 2.0 Routes                                   #
# ------------------------------------------------------------------ #

@router.get("/register", response_class=HTMLResponse, name="register")
def register_page(
    request: Request,
    focus: str = "Expense",
    user: User | None = Depends(get_optional_user),
):
    if user is not None:
        return RedirectResponse(url="/dashboard", status_code=status.HTTP_303_SEE_OTHER)
    selected_focus = focus if focus in EBI_BUCKETS else "Expense"
    return _render(
        request,
        "register.html",
        {"selected_focus": selected_focus, "ebi_buckets": EBI_BUCKETS},
    )


@router.post("/register", response_class=HTMLResponse)
def register_submit(
    request: Request,
    name: str = Form(...),
    email: str = Form(...),
    password: str = Form(...),
    ebi_focus: str = Form("Expense"),
    csrf_token: str | None = Form(None),
    _rl: None = Depends(rate_limit_auth),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request, csrf_token)
    try:
        user = register_user(
            db,
            name=name,
            email=email,
            password=password,
            ebi_focus=ebi_focus,
        )
    except ServiceValidationError as exc:
        return _render(
            request,
            "register.html",
            {
                "error": str(exc),
                "form_name": name,
                "form_email": email,
                "selected_focus": ebi_focus if ebi_focus in EBI_BUCKETS else "Expense",
                "ebi_buckets": EBI_BUCKETS,
            },
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    token, _ = create_access_token(user.id, user.email)
    resp = RedirectResponse(url="/dashboard?welcome=1", status_code=status.HTTP_303_SEE_OTHER)
    set_auth_cookie(resp, token)
    return resp


@router.get("/login", response_class=HTMLResponse, name="login")
def login_page(
    request: Request,
    next: str = "/dashboard",
    error: str | None = None,
    logged_out: int | None = None,
    user: User | None = Depends(get_optional_user),
):
    if user is not None:
        return RedirectResponse(
            url=_safe_next_url(next),
            status_code=status.HTTP_303_SEE_OTHER,
        )
    notice = "You have signed out safely." if logged_out else None
    return _render(
        request,
        "login.html",
        {
            "next_url": _safe_next_url(next),
            "error": error,
            "notice": notice,
        },
    )


@router.post("/login", response_class=HTMLResponse)
def login_submit(
    request: Request,
    email: str = Form(...),
    password: str = Form(...),
    next: str = Form("/dashboard"),
    csrf_token: str | None = Form(None),
    _rl: None = Depends(rate_limit_auth),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request, csrf_token)
    user = authenticate_user(db, email=email, password=password)
    if user is None:
        return _render(
            request,
            "login.html",
            {
                "error": "Invalid email or password.",
                "form_email": email,
                "next_url": _safe_next_url(next),
            },
            status_code=status.HTTP_401_UNAUTHORIZED,
        )

    token, _ = create_access_token(user.id, user.email)
    resp = RedirectResponse(
        url=_safe_next_url(next),
        status_code=status.HTTP_303_SEE_OTHER,
    )
    set_auth_cookie(resp, token)
    return resp


@router.post("/logout", name="logout_post")
def logout_post(
    request: Request,
    csrf_token: str | None = Form(None),
):
    verify_csrf_token(request, csrf_token)
    resp = RedirectResponse(url="/login?logged_out=1", status_code=status.HTTP_303_SEE_OTHER)
    clear_auth_cookie(resp)
    return resp


@router.get("/logout", name="logout")
def logout_get():
    resp = RedirectResponse(url="/login?logged_out=1", status_code=status.HTTP_303_SEE_OTHER)
    clear_auth_cookie(resp)
    return resp


@router.get("/auth/oauth/{provider}", name="oauth_start")
def oauth_start(provider: str):
    provider_clean = provider.lower().strip()
    if provider_clean not in SUPPORTED_OAUTH_PROVIDERS:
        raise HTTPException(status_code=404, detail="Unsupported OAuth provider.")

    if not is_provider_configured(provider_clean):
        msg = quote_plus(
            f"{provider_clean.title()} OAuth 2.0 is ready — add {provider_clean.upper()}_CLIENT_ID and {provider_clean.upper()}_CLIENT_SECRET in .env to enable it."
        )
        return RedirectResponse(
            url=f"/login?error={msg}",
            status_code=status.HTTP_303_SEE_OTHER,
        )

    settings = get_settings()
    redirect_uri = f"{settings.oauth_redirect_base_url.rstrip('/')}/auth/oauth/{provider_clean}/callback"
    state = create_oauth_state(provider_clean)
    auth_url = build_authorization_url(provider_clean, redirect_uri=redirect_uri, state=state)

    resp = RedirectResponse(url=auth_url, status_code=status.HTTP_302_FOUND)
    set_oauth_state_cookie(resp, state)
    return resp


@router.get("/auth/oauth/{provider}/callback", name="oauth_callback")
async def oauth_callback(
    provider: str,
    request: Request,
    code: str | None = None,
    state: str | None = None,
    db: Session = Depends(get_db),
):
    provider_clean = provider.lower().strip()
    state_cookie = request.cookies.get(OAUTH_STATE_COOKIE)
    if not code or not verify_oauth_state(provider_clean, state, state_cookie):
        msg = quote_plus("OAuth verification failed or expired. Please try signing in again.")
        resp = RedirectResponse(url=f"/login?error={msg}", status_code=status.HTTP_303_SEE_OTHER)
        clear_oauth_state_cookie(resp)
        return resp

    settings = get_settings()
    redirect_uri = f"{settings.oauth_redirect_base_url.rstrip('/')}/auth/oauth/{provider_clean}/callback"
    profile = await exchange_code_for_profile(provider_clean, code=code, redirect_uri=redirect_uri)
    user = get_or_create_oauth_user(
        db,
        provider=provider_clean,
        oauth_sub=profile["oauth_sub"],
        email=profile["email"],
        name=profile["name"],
    )
    token, _ = create_access_token(user.id, user.email)
    resp = RedirectResponse(url="/dashboard", status_code=status.HTTP_303_SEE_OTHER)
    clear_oauth_state_cookie(resp)
    set_auth_cookie(resp, token)
    return resp


# ------------------------------------------------------------------ #
# Authenticated Finamo EBI Suite Pages                                #
# ------------------------------------------------------------------ #

@router.get("/dashboard", response_class=HTMLResponse, name="dashboard")
def dashboard_page(
    request: Request,
    month: str | None = None,
    welcome: int | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        active_month = validate_month_key(month)
    except ServiceValidationError:
        active_month = current_month_key()

    summary = get_ebi_dashboard_summary(db, user, month=active_month)
    recent_expenses = list_expenses(db, user_id=user.id, month=active_month, limit=8)
    return _render(
        request,
        "dashboard.html",
        {
            "active_page": "dashboard",
            "active_month": active_month,
            "welcome": bool(welcome),
            "summary": summary,
            "recent_expenses": recent_expenses,
            "categories": EXPENSE_CATEGORIES,
            "ebi_buckets": EBI_BUCKETS,
            "payment_methods": PAYMENT_METHODS,
        },
    )


@router.get("/expenses", response_class=HTMLResponse, name="expenses_list")
def expenses_page(
    request: Request,
    month: str | None = None,
    category: str | None = None,
    ebi_bucket: str | None = None,
    q: str | None = None,
    saved: str | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        active_month = validate_month_key(month) if month else current_month_key()
    except ServiceValidationError:
        active_month = current_month_key()

    items = list_expenses(
        db,
        user_id=user.id,
        month=active_month,
        category=category,
        ebi_bucket=ebi_bucket,
        q=q,
    )
    month_stats = summarize_month_expenses(db, user_id=user.id, month=active_month)
    return _render(
        request,
        "expenses.html",
        {
            "active_page": "expenses",
            "active_month": active_month,
            "filter_category": category or "",
            "filter_bucket": ebi_bucket or "",
            "filter_q": q or "",
            "expenses": items,
            "month_stats": month_stats,
            "categories": EXPENSE_CATEGORIES,
            "ebi_buckets": EBI_BUCKETS,
            "saved": saved,
        },
    )


@router.get("/expenses/add", response_class=HTMLResponse, name="add_expense")
def add_expense_page(
    request: Request,
    bucket: str = "Expense",
    user: User = Depends(get_current_user),
):
    return _render(
        request,
        "expense_form.html",
        {
            "active_page": "expenses",
            "mode": "add",
            "expense": None,
            "default_bucket": bucket if bucket in EBI_BUCKETS else "Expense",
            "categories": EXPENSE_CATEGORIES,
            "ebi_buckets": EBI_BUCKETS,
            "payment_methods": PAYMENT_METHODS,
        },
    )


@router.post("/expenses/add", response_class=HTMLResponse)
def add_expense_submit(
    request: Request,
    title: str = Form(...),
    amount: str = Form(...),
    category: str = Form(...),
    ebi_bucket: str = Form("Expense"),
    payment_method: str = Form("UPI"),
    expense_date: str = Form(""),
    is_recurring: str | None = Form(None),
    notes: str = Form(""),
    csrf_token: str | None = Form(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request, csrf_token)
    try:
        create_expense(
            db,
            user_id=user.id,
            title=title,
            amount=amount,
            category=category,
            ebi_bucket=ebi_bucket,
            payment_method=payment_method,
            expense_date=expense_date or None,
            is_recurring=bool(is_recurring),
            notes=notes,
        )
    except ServiceValidationError as exc:
        return _render(
            request,
            "expense_form.html",
            {
                "active_page": "expenses",
                "mode": "add",
                "error": str(exc),
                "expense": None,
                "form_data": {
                    "title": title,
                    "amount": amount,
                    "category": category,
                    "ebi_bucket": ebi_bucket,
                    "payment_method": payment_method,
                    "expense_date": expense_date,
                    "is_recurring": bool(is_recurring),
                    "notes": notes,
                },
                "default_bucket": ebi_bucket,
                "categories": EXPENSE_CATEGORIES,
                "ebi_buckets": EBI_BUCKETS,
                "payment_methods": PAYMENT_METHODS,
            },
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    return RedirectResponse(
        url="/expenses?saved=created",
        status_code=status.HTTP_303_SEE_OTHER,
    )


@router.get("/expenses/{id}/edit", response_class=HTMLResponse, name="edit_expense")
def edit_expense_page(
    id: int,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    expense = get_user_expense(db, user_id=user.id, expense_id=id)
    if expense is None:
        raise HTTPException(status_code=404, detail="Expense not found.")
    return _render(
        request,
        "expense_form.html",
        {
            "active_page": "expenses",
            "mode": "edit",
            "expense": expense,
            "default_bucket": expense.ebi_bucket,
            "categories": EXPENSE_CATEGORIES,
            "ebi_buckets": EBI_BUCKETS,
            "payment_methods": PAYMENT_METHODS,
        },
    )


@router.post("/expenses/{id}/edit", response_class=HTMLResponse)
def edit_expense_submit(
    id: int,
    request: Request,
    title: str = Form(...),
    amount: str = Form(...),
    category: str = Form(...),
    ebi_bucket: str = Form("Expense"),
    payment_method: str = Form("UPI"),
    expense_date: str = Form(""),
    is_recurring: str | None = Form(None),
    notes: str = Form(""),
    csrf_token: str | None = Form(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request, csrf_token)
    existing = get_user_expense(db, user_id=user.id, expense_id=id)
    if existing is None:
        raise HTTPException(status_code=404, detail="Expense not found.")

    try:
        update_expense(
            db,
            user_id=user.id,
            expense_id=id,
            title=title,
            amount=amount,
            category=category,
            ebi_bucket=ebi_bucket,
            payment_method=payment_method,
            expense_date=expense_date or None,
            is_recurring=bool(is_recurring),
            notes=notes,
        )
    except ServiceValidationError as exc:
        return _render(
            request,
            "expense_form.html",
            {
                "active_page": "expenses",
                "mode": "edit",
                "error": str(exc),
                "expense": existing,
                "default_bucket": ebi_bucket,
                "categories": EXPENSE_CATEGORIES,
                "ebi_buckets": EBI_BUCKETS,
                "payment_methods": PAYMENT_METHODS,
            },
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    return RedirectResponse(
        url="/expenses?saved=updated",
        status_code=status.HTTP_303_SEE_OTHER,
    )


@router.post("/expenses/{id}/delete", name="delete_expense_post")
def delete_expense_submit(
    id: int,
    request: Request,
    csrf_token: str | None = Form(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request, csrf_token)
    if not delete_expense(db, user_id=user.id, expense_id=id):
        raise HTTPException(status_code=404, detail="Expense not found.")
    return RedirectResponse(
        url="/expenses?saved=deleted",
        status_code=status.HTTP_303_SEE_OTHER,
    )


@router.get("/expenses/{id}/delete", name="delete_expense")
def delete_expense_get_guard(
    id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if get_user_expense(db, user_id=user.id, expense_id=id) is None:
        raise HTTPException(status_code=404, detail="Expense not found.")
    return RedirectResponse(url="/expenses", status_code=status.HTTP_303_SEE_OTHER)


@router.get("/budgets", response_class=HTMLResponse, name="budgets_page")
def budgets_page(
    request: Request,
    month: str | None = None,
    saved: str | None = None,
    error: str | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        active_month = validate_month_key(month)
    except ServiceValidationError:
        active_month = current_month_key()

    budget_data = get_budget_status_list(db, user_id=user.id, month=active_month)
    return _render(
        request,
        "budgets.html",
        {
            "active_page": "budgets",
            "active_month": active_month,
            "budget_data": budget_data,
            "categories": EXPENSE_CATEGORIES,
            "saved": saved,
            "error": error,
        },
    )


@router.post("/budgets", response_class=HTMLResponse)
def budgets_upsert_submit(
    request: Request,
    category: str = Form(...),
    month: str = Form(""),
    limit_amount: str = Form(...),
    alert_threshold_pct: int = Form(80),
    csrf_token: str | None = Form(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request, csrf_token)
    target_month = month.strip() or current_month_key()
    try:
        upsert_budget(
            db,
            user_id=user.id,
            category=category,
            month=target_month,
            limit_amount=limit_amount,
            alert_threshold_pct=alert_threshold_pct,
        )
    except ServiceValidationError as exc:
        msg = quote_plus(str(exc))
        return RedirectResponse(
            url=f"/budgets?month={quote_plus(target_month)}&error={msg}",
            status_code=status.HTTP_303_SEE_OTHER,
        )

    return RedirectResponse(
        url=f"/budgets?month={quote_plus(target_month)}&saved=1",
        status_code=status.HTTP_303_SEE_OTHER,
    )


@router.post("/budgets/{id}/delete")
def budgets_delete_submit(
    id: int,
    request: Request,
    month: str = Form(""),
    csrf_token: str | None = Form(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request, csrf_token)
    if not delete_budget(db, user_id=user.id, budget_id=id):
        raise HTTPException(status_code=404, detail="Budget not found.")
    target_month = month.strip() or current_month_key()
    return RedirectResponse(
        url=f"/budgets?month={quote_plus(target_month)}&saved=deleted",
        status_code=status.HTTP_303_SEE_OTHER,
    )


@router.get("/wealth", response_class=HTMLResponse, name="wealth_page")
def wealth_page(
    request: Request,
    saved: str | None = None,
    error: str | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    wealth_data = get_wealth_overview(db, user_id=user.id)
    return _render(
        request,
        "wealth.html",
        {
            "active_page": "wealth",
            "wealth": wealth_data,
            "asset_categories": ASSET_CATEGORIES,
            "liability_categories": LIABILITY_CATEGORIES,
            "saved": saved,
            "error": error,
        },
    )


@router.post("/wealth")
def wealth_create_submit(
    request: Request,
    name: str = Form(...),
    item_type: str = Form(...),
    category: str = Form(...),
    amount: str = Form(...),
    due_day: str = Form(""),
    notes: str = Form(""),
    csrf_token: str | None = Form(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request, csrf_token)
    try:
        create_wealth_item(
            db,
            user_id=user.id,
            name=name,
            item_type=item_type,
            category=category,
            amount=amount,
            due_day=due_day or None,
            notes=notes,
        )
    except ServiceValidationError as exc:
        msg = quote_plus(str(exc))
        return RedirectResponse(
            url=f"/wealth?error={msg}",
            status_code=status.HTTP_303_SEE_OTHER,
        )

    return RedirectResponse(
        url="/wealth?saved=1",
        status_code=status.HTTP_303_SEE_OTHER,
    )


@router.post("/wealth/{id}/delete")
def wealth_delete_submit(
    id: int,
    request: Request,
    csrf_token: str | None = Form(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request, csrf_token)
    if not delete_wealth_item(db, user_id=user.id, item_id=id):
        raise HTTPException(status_code=404, detail="Wealth item not found.")
    return RedirectResponse(
        url="/wealth?saved=deleted",
        status_code=status.HTTP_303_SEE_OTHER,
    )


@router.get("/profile", response_class=HTMLResponse, name="profile")
def profile_page(
    request: Request,
    saved: str | None = None,
    error: str | None = None,
    user: User = Depends(get_current_user),
):
    return _render(
        request,
        "profile.html",
        {
            "active_page": "profile",
            "currencies": SUPPORTED_CURRENCIES,
            "ebi_buckets": EBI_BUCKETS,
            "saved": saved,
            "error": error,
        },
    )


@router.post("/profile")
def profile_update_submit(
    request: Request,
    name: str = Form(...),
    currency: str = Form("₹"),
    monthly_income: str = Form("0"),
    ebi_focus: str = Form("Expense"),
    csrf_token: str | None = Form(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request, csrf_token)
    try:
        update_user_profile(
            db,
            user=user,
            name=name,
            currency=currency,
            monthly_income=monthly_income,
            ebi_focus=ebi_focus,
        )
    except ServiceValidationError as exc:
        msg = quote_plus(str(exc))
        return RedirectResponse(
            url=f"/profile?error={msg}",
            status_code=status.HTTP_303_SEE_OTHER,
        )

    return RedirectResponse(
        url="/profile?saved=profile",
        status_code=status.HTTP_303_SEE_OTHER,
    )


@router.post("/profile/password")
def profile_password_submit(
    request: Request,
    current_password: str = Form(""),
    new_password: str = Form(...),
    csrf_token: str | None = Form(None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request, csrf_token)
    try:
        change_user_password(
            db,
            user=user,
            current_password=current_password,
            new_password=new_password,
        )
    except ServiceValidationError as exc:
        msg = quote_plus(str(exc))
        return RedirectResponse(
            url=f"/profile?error={msg}",
            status_code=status.HTTP_303_SEE_OTHER,
        )

    return RedirectResponse(
        url="/profile?saved=password",
        status_code=status.HTTP_303_SEE_OTHER,
    )
