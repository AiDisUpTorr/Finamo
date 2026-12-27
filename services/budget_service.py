from decimal import Decimal
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from database.models import EXPENSE_CATEGORIES, Budget
from services import ServiceValidationError
from services.expense_service import (
    parse_positive_amount,
    summarize_month_expenses,
    validate_month_key,
)


def upsert_budget(
    db: Session,
    user_id: int,
    category: str,
    month: str | None,
    limit_amount: Decimal | float | int | str,
    alert_threshold_pct: int = 80,
) -> Budget:
    if category not in EXPENSE_CATEGORIES:
        raise ServiceValidationError("Please choose a valid budget category.")

    valid_month = validate_month_key(month)
    clean_limit = parse_positive_amount(limit_amount, "Monthly budget limit")

    try:
        threshold = int(alert_threshold_pct)
    except (TypeError, ValueError) as exc:
        raise ServiceValidationError("Alert threshold must be a whole percentage.") from exc

    if threshold < 10 or threshold > 100:
        raise ServiceValidationError("Alert threshold must be between 10% and 100%.")

    existing = db.scalar(
        select(Budget).where(
            Budget.user_id == user_id,
            Budget.category == category,
            Budget.month == valid_month,
        )
    )
    if existing is not None:
        existing.limit_amount = clean_limit
        existing.alert_threshold_pct = threshold
        db.commit()
        db.refresh(existing)
        return existing

    budget = Budget(
        user_id=user_id,
        category=category,
        month=valid_month,
        limit_amount=clean_limit,
        alert_threshold_pct=threshold,
    )
    db.add(budget)
    db.commit()
    db.refresh(budget)
    return budget


def delete_budget(db: Session, user_id: int, budget_id: int) -> bool:
    budget = db.scalar(
        select(Budget).where(Budget.id == budget_id, Budget.user_id == user_id)
    )
    if budget is None:
        return False
    db.delete(budget)
    db.commit()
    return True


def get_budget_status_list(
    db: Session,
    user_id: int,
    month: str | None = None,
) -> dict[str, Any]:
    target_month = validate_month_key(month)
    budgets = list(
        db.scalars(
            select(Budget)
            .where(Budget.user_id == user_id, Budget.month == target_month)
            .order_by(Budget.category.asc())
        ).all()
    )
    expense_summary = summarize_month_expenses(db, user_id=user_id, month=target_month)
    category_spend: dict[str, Decimal] = expense_summary["by_category"]

    zero = Decimal("0.00")
    total_budgeted = zero
    total_spent_in_budgets = zero
    alerts_count = 0
    exceeded_count = 0
    enriched: list[dict[str, Any]] = []

    for b in budgets:
        limit_amt = Decimal(b.limit_amount)
        spent_amt = category_spend.get(b.category, zero)
        remaining_amt = limit_amt - spent_amt
        utilization_pct = (
            float((spent_amt / limit_amt) * Decimal("100")) if limit_amt > zero else 0.0
        )
        rounded_pct = round(utilization_pct, 1)

        if spent_amt >= limit_amt:
            status_label = "exceeded"
            alerts_count += 1
            exceeded_count += 1
        elif rounded_pct >= b.alert_threshold_pct:
            status_label = "warning"
            alerts_count += 1
        else:
            status_label = "on_track"

        total_budgeted += limit_amt
        total_spent_in_budgets += spent_amt

        enriched.append(
            {
                "id": b.id,
                "category": b.category,
                "month": b.month,
                "limit_amount": limit_amt,
                "spent_amount": spent_amt,
                "remaining_amount": remaining_amt,
                "utilization_pct": rounded_pct,
                "bar_width_pct": min(100.0, max(0.0, rounded_pct)),
                "alert_threshold_pct": b.alert_threshold_pct,
                "status": status_label,
            }
        )

    overall_pct = (
        round(float((total_spent_in_budgets / total_budgeted) * Decimal("100")), 1)
        if total_budgeted > zero
        else 0.0
    )

    return {
        "month": target_month,
        "items": enriched,
        "total_budgeted": total_budgeted,
        "total_spent_in_budgets": total_spent_in_budgets,
        "overall_utilization_pct": overall_pct,
        "alerts_count": alerts_count,
        "exceeded_count": exceeded_count,
    }
