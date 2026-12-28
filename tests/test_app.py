import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import app
from database.db import get_db
from database.models import Base
from security.middleware import auth_rate_limiter


@pytest.fixture()
def isolated_client():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    Base.metadata.create_all(bind=test_engine)
    TestingSessionLocal = sessionmaker(
        bind=test_engine, autoflush=False, autocommit=False, expire_on_commit=False
    )

    def _override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    auth_rate_limiter.reset()
    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=test_engine)


def test_html_pages_and_static_assets(isolated_client: TestClient):
    for path, expected in [
        ("/", 'href="/privacy"'),
        ("/register", "Create your account"),
        ("/login", "Welcome back"),
        ("/terms", "Acceptance of Terms"),
        ("/privacy", "Data We Collect"),
    ]:
        res = isolated_client.get(path)
        assert res.status_code == 200
        assert "text/html" in res.headers["content-type"]
        assert expected in res.text
        assert "/static/css/style.css" in res.text
        assert "/static/js/main.js" in res.text

    assert isolated_client.get("/static/css/style.css").status_code == 200
    assert isolated_client.get("/static/js/main.js").status_code == 200


def test_protected_ssr_redirects_and_validation(isolated_client: TestClient):
    for protected in ["/dashboard", "/profile", "/expenses/add", "/expenses/1/edit"]:
        res = isolated_client.get(protected, follow_redirects=False)
        assert res.status_code == 303
        assert res.headers["location"].startswith("/login?next=")

    logout_res = isolated_client.get("/logout", follow_redirects=False)
    assert logout_res.status_code == 303
    assert logout_res.headers["location"] == "/login?logged_out=1"

    assert isolated_client.get("/api/v1/summary").status_code == 401


def test_cors_preflight_for_expo_web(isolated_client: TestClient):
    res = isolated_client.options(
        "/api/v1/auth/login",
        headers={
            "Origin": "http://localhost:8081",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Authorization,Content-Type",
        },
    )
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "http://localhost:8081"


def test_react_native_bearer_api_end_to_end(isolated_client: TestClient):
    # 1. Public metadata
    meta_res = isolated_client.get("/api/v1/meta")
    assert meta_res.status_code == 200
    assert "Expense" in meta_res.json()["ebi_buckets"]

    # 2. Register via JSON API
    reg_res = isolated_client.post(
        "/api/v1/auth/register",
        json={
            "name": "Aarav Mehta",
            "email": "aarav@finamo.app",
            "password": "StrongPassword123!",
            "ebi_focus": "Invest",
        },
    )
    assert reg_res.status_code == 201
    reg_data = reg_res.json()
    token = reg_data["access_token"]
    assert reg_data["user"]["ebi_focus"] == "Invest"
    headers = {"Authorization": f"Bearer {token}"}

    # 3. Login via JSON API & verify /auth/me
    login_res = isolated_client.post(
        "/api/v1/auth/login",
        json={"email": "aarav@finamo.app", "password": "StrongPassword123!"},
    )
    assert login_res.status_code == 200
    assert login_res.json()["access_token"]

    me_res = isolated_client.get("/api/v1/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["user"]["email"] == "aarav@finamo.app"

    # 4. Update profile baseline & rotate password
    prof_res = isolated_client.put(
        "/api/v1/profile",
        headers=headers,
        json={
            "name": "Aarav K. Mehta",
            "currency": "$",
            "monthly_income": 6500.00,
            "ebi_focus": "Budget",
        },
    )
    assert prof_res.status_code == 200
    assert prof_res.json()["user"]["currency"] == "$"
    assert prof_res.json()["user"]["monthly_income"] == 6500.0

    pw_res = isolated_client.post(
        "/api/v1/profile/password",
        headers=headers,
        json={
            "current_password": "StrongPassword123!",
            "new_password": "NewStrongPassword456!",
        },
    )
    assert pw_res.status_code == 200
    assert pw_res.json()["updated"] is True

    # 5. Expenses CRUD + stats
    exp_res = isolated_client.post(
        "/api/v1/expenses",
        headers=headers,
        json={
            "title": "Index ETF SIP",
            "amount": 1200.0,
            "category": "Investments & SIP",
            "ebi_bucket": "Invest",
            "payment_method": "Auto-Debit",
            "expense_date": "2026-12-15",
            "is_recurring": True,
            "notes": "Monthly compounding",
        },
    )
    assert exp_res.status_code == 201
    exp_id = exp_res.json()["id"]

    single_exp = isolated_client.get(f"/api/v1/expenses/{exp_id}", headers=headers)
    assert single_exp.status_code == 200
    assert single_exp.json()["title"] == "Index ETF SIP"
    assert isolated_client.get("/api/v1/expenses/99999", headers=headers).status_code == 404

    list_res = isolated_client.get("/api/v1/expenses?month=2026-12", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()["items"]) == 1
    assert list_res.json()["stats"]["invest_bucket_total"] == 1200.0

    # 6. Budget upsert + Wealth item + Dashboard summary
    bud_res = isolated_client.post(
        "/api/v1/budgets",
        headers=headers,
        json={
            "category": "Food & Dining",
            "month": "2026-12",
            "limit_amount": 800.0,
            "alert_threshold_pct": 75,
        },
    )
    assert bud_res.status_code == 201

    wealth_res = isolated_client.post(
        "/api/v1/wealth",
        headers=headers,
        json={
            "name": "Emergency Reserve",
            "item_type": "asset",
            "category": "Emergency Reserve",
            "amount": 25000.0,
        },
    )
    assert wealth_res.status_code == 201

    bud_list_res = isolated_client.get("/api/v1/budgets?month=2026-12", headers=headers)
    assert bud_list_res.status_code == 200
    assert "alerts_count" in bud_list_res.json()
    assert "exceeded_count" in bud_list_res.json()

    wealth_list_res = isolated_client.get("/api/v1/wealth", headers=headers)
    assert wealth_list_res.status_code == 200
    assert wealth_list_res.json()["verdict_tone"] == "emerald"

    sum_res = isolated_client.get("/api/v1/summary?month=2026-12", headers=headers)
    assert sum_res.status_code == 200
    s_data = sum_res.json()
    assert s_data["currency"] == "$"
    assert s_data["wealth"]["net_worth"] == 25000.0
    assert s_data["wealth"]["verdict_tone"] == "emerald"
    assert len(s_data["recent_expenses"]) == 1
    assert len(s_data["budgets"]["items"]) == 1

    # 7. Cleanup delete endpoints
    assert isolated_client.delete(f"/api/v1/expenses/{exp_id}", headers=headers).status_code == 200
    assert (
        isolated_client.delete(f"/api/v1/budgets/{bud_res.json()['id']}", headers=headers).status_code
        == 200
    )
    assert (
        isolated_client.delete(f"/api/v1/wealth/{wealth_res.json()['id']}", headers=headers).status_code
        == 200
    )
