from datetime import date
from decimal import Decimal
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from config import get_settings
from database.db import check_db_health, get_db
from database.models import User
from security.auth import get_current_user
from security.csrf import verify_csrf_token
from services import ServiceValidationError
from services.budget_service import delete_budget, get_budget_status_list, upsert_budget
from services.expense_service import (
    create_expense,
    delete_expense,
    list_expenses,
    update_expense,
)
from services.wealth_service import (
    create_wealth_item,
    delete_wealth_item,
    get_ebi_dashboard_summary,
    get_wealth_overview,
)

router = APIRouter()


class ExpenseIn(BaseModel):
    title: str = Field(..., min_length=1, max_length=160)
    amount: Decimal = Field(..., gt=0)
    category: str
    ebi_bucket: str = "Expense"
    payment_method: str = "UPI"
    expense_date: date | None = None
    is_recurring: bool = False
    notes: str | None = None


class BudgetIn(BaseModel):
    category: str
    month: str | None = None
    limit_amount: Decimal = Field(..., gt=0)
    alert_threshold_pct: int = Field(default=80, ge=10, le=100)


class WealthItemIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    item_type: str
    category: str
    amount: Decimal = Field(..., gt=0)
    due_day: int | None = Field(default=None, ge=1, le=31)
    notes: str | None = None


def _serialize_expense(e) -> dict[str, Any]:
    return {
        "id": e.id,
        "title": e.title,
        "amount": float(e.amount),
        "category": e.category,
        "ebi_bucket": e.ebi_bucket,
        "payment_method": e.payment_method,
        "expense_date": e.expense_date.isoformat(),
        "is_recurring": e.is_recurring,
        "notes": e.notes,
    }


def _serialize_wealth_item(i) -> dict[str, Any]:
    return {
        "id": i.id,
        "name": i.name,
        "item_type": i.item_type,
        "category": i.category,
        "amount": float(i.amount),
        "due_day": i.due_day,
        "notes": i.notes,
    }


@router.get("/health", tags=["Health"])
@router.get("/api/v1/health", tags=["Health"])
def health_check(db: Session = Depends(get_db)):
    settings = get_settings()
    db_ok = check_db_health(db)
    payload = {
        "status": "healthy" if db_ok else "unhealthy",
        "app": settings.app_name,
        "environment": settings.app_env,
        "database": "connected" if db_ok else "unreachable",
    }
    code = status.HTTP_200_OK if db_ok else status.HTTP_503_SERVICE_UNAVAILABLE
    return JSONResponse(status_code=code, content=payload)


@router.get("/api/v1/summary", tags=["EBI Summary"])
def api_summary(
    month: str | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        summary = get_ebi_dashboard_summary(db, user, month=month)
    except ServiceValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return {
        "month": summary["month"],
        "currency": user.currency,
        "monthly_income": float(summary["monthly_income"]),
        "monthly_surplus": float(summary["monthly_surplus"]),
        "health_score": summary["health_score"],
        "trajectory_mode": summary["trajectory_mode"],
        "is_pro_mode": summary["is_pro_mode"],
        "ebi_split": summary["ebi_split"],
        "expenses": {
            "count": summary["expenses"]["count"],
            "total_outflow": float(summary["expenses"]["total_outflow"]),
            "non_invest_spend": float(summary["expenses"]["non_invest_spend"]),
            "expense_bucket_total": float(summary["expenses"]["expense_bucket_total"]),
            "budget_bucket_total": float(summary["expenses"]["budget_bucket_total"]),
            "invest_bucket_total": float(summary["expenses"]["invest_bucket_total"]),
            "by_category": {
                k: float(v) for k, v in summary["expenses"]["by_category"].items()
            },
        },
        "budgets": {
            "total_budgeted": float(summary["budgets"]["total_budgeted"]),
            "total_spent_in_budgets": float(summary["budgets"]["total_spent_in_budgets"]),
            "overall_utilization_pct": summary["budgets"]["overall_utilization_pct"],
            "alerts_count": summary["budgets"]["alerts_count"],
            "exceeded_count": summary["budgets"]["exceeded_count"],
        },
        "wealth": {
            "total_assets": float(summary["wealth"]["total_assets"]),
            "total_liabilities": float(summary["wealth"]["total_liabilities"]),
            "net_worth": float(summary["wealth"]["net_worth"]),
            "beam_tilt_deg": summary["wealth"]["beam_tilt_deg"],
            "verdict": summary["wealth"]["verdict"],
        },
    }


@router.get("/api/v1/expenses", tags=["Expenses"])
def api_list_expenses(
    month: str | None = None,
    category: str | None = None,
    ebi_bucket: str | None = None,
    q: str | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        rows = list_expenses(
            db,
            user_id=user.id,
            month=month,
            category=category,
            ebi_bucket=ebi_bucket,
            q=q,
        )
    except ServiceValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"items": [_serialize_expense(r) for r in rows]}


@router.post("/api/v1/expenses", status_code=status.HTTP_201_CREATED, tags=["Expenses"])
def api_create_expense(
    payload: ExpenseIn,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request)
    try:
        created = create_expense(
            db,
            user_id=user.id,
            title=payload.title,
            amount=payload.amount,
            category=payload.category,
            ebi_bucket=payload.ebi_bucket,
            payment_method=payload.payment_method,
            expense_date=payload.expense_date,
            is_recurring=payload.is_recurring,
            notes=payload.notes,
        )
    except ServiceValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return _serialize_expense(created)


@router.put("/api/v1/expenses/{expense_id}", tags=["Expenses"])
def api_update_expense(
    expense_id: int,
    payload: ExpenseIn,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request)
    try:
        updated = update_expense(
            db,
            user_id=user.id,
            expense_id=expense_id,
            title=payload.title,
            amount=payload.amount,
            category=payload.category,
            ebi_bucket=payload.ebi_bucket,
            payment_method=payload.payment_method,
            expense_date=payload.expense_date,
            is_recurring=payload.is_recurring,
            notes=payload.notes,
        )
    except ServiceValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if updated is None:
        raise HTTPException(status_code=404, detail="Expense not found.")
    return _serialize_expense(updated)


@router.delete("/api/v1/expenses/{expense_id}", tags=["Expenses"])
def api_delete_expense(
    expense_id: int,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request)
    if not delete_expense(db, user_id=user.id, expense_id=expense_id):
        raise HTTPException(status_code=404, detail="Expense not found.")
    return {"deleted": True, "id": expense_id}


@router.get("/api/v1/budgets", tags=["Budgets"])
def api_list_budgets(
    month: str | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        data = get_budget_status_list(db, user_id=user.id, month=month)
    except ServiceValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {
        "month": data["month"],
        "total_budgeted": float(data["total_budgeted"]),
        "total_spent_in_budgets": float(data["total_spent_in_budgets"]),
        "overall_utilization_pct": data["overall_utilization_pct"],
        "items": [
            {
                **item,
                "limit_amount": float(item["limit_amount"]),
                "spent_amount": float(item["spent_amount"]),
                "remaining_amount": float(item["remaining_amount"]),
            }
            for item in data["items"]
        ],
    }


@router.post("/api/v1/budgets", status_code=status.HTTP_201_CREATED, tags=["Budgets"])
def api_upsert_budget(
    payload: BudgetIn,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request)
    try:
        b = upsert_budget(
            db,
            user_id=user.id,
            category=payload.category,
            month=payload.month,
            limit_amount=payload.limit_amount,
            alert_threshold_pct=payload.alert_threshold_pct,
        )
    except ServiceValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {
        "id": b.id,
        "category": b.category,
        "month": b.month,
        "limit_amount": float(b.limit_amount),
        "alert_threshold_pct": b.alert_threshold_pct,
    }


@router.delete("/api/v1/budgets/{budget_id}", tags=["Budgets"])
def api_delete_budget(
    budget_id: int,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request)
    if not delete_budget(db, user_id=user.id, budget_id=budget_id):
        raise HTTPException(status_code=404, detail="Budget not found.")
    return {"deleted": True, "id": budget_id}


@router.get("/api/v1/wealth", tags=["Wealth"])
def api_get_wealth(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    data = get_wealth_overview(db, user_id=user.id)
    return {
        "total_assets": float(data["total_assets"]),
        "total_liabilities": float(data["total_liabilities"]),
        "net_worth": float(data["net_worth"]),
        "asset_share_pct": data["asset_share_pct"],
        "beam_tilt_deg": data["beam_tilt_deg"],
        "verdict": data["verdict"],
        "assets": [_serialize_wealth_item(i) for i in data["assets"]],
        "liabilities": [_serialize_wealth_item(i) for i in data["liabilities"]],
    }


@router.post("/api/v1/wealth", status_code=status.HTTP_201_CREATED, tags=["Wealth"])
def api_create_wealth(
    payload: WealthItemIn,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request)
    try:
        item = create_wealth_item(
            db,
            user_id=user.id,
            name=payload.name,
            item_type=payload.item_type,
            category=payload.category,
            amount=payload.amount,
            due_day=payload.due_day,
            notes=payload.notes,
        )
    except ServiceValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return _serialize_wealth_item(item)


@router.delete("/api/v1/wealth/{item_id}", tags=["Wealth"])
def api_delete_wealth(
    item_id: int,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_csrf_token(request)
    if not delete_wealth_item(db, user_id=user.id, item_id=item_id):
        raise HTTPException(status_code=404, detail="Wealth item not found.")
    return {"deleted": True, "id": item_id}
