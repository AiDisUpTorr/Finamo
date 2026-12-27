from decimal import Decimal
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from database.models import ASSET_CATEGORIES, LIABILITY_CATEGORIES, User, WealthItem
from services import ServiceValidationError
from services.budget_service import get_budget_status_list
from services.expense_service import (
    parse_positive_amount,
    summarize_month_expenses,
    validate_month_key,
)


def create_wealth_item(
    db: Session,
    user_id: int,
    name: str,
    item_type: str,
    category: str,
    amount: Decimal | float | int | str,
    due_day: int | str | None = None,
    notes: str | None = None,
) -> WealthItem:
    clean_name = (name or "").strip()
    if not clean_name or len(clean_name) > 160:
        raise ServiceValidationError("Item name is required (max 160 characters).")

    normalized_type = (item_type or "").strip().lower()
    if normalized_type not in ("asset", "liability"):
        raise ServiceValidationError("Item type must be either 'asset' or 'liability'.")

    allowed_categories = (
        ASSET_CATEGORIES if normalized_type == "asset" else LIABILITY_CATEGORIES
    )
    clean_category = (category or "").strip()
    if clean_category not in allowed_categories:
        raise ServiceValidationError("Please choose a valid category for this item.")

    clean_amount = parse_positive_amount(amount, "Item value")

    parsed_due_day: int | None = None
    if due_day is not None and str(due_day).strip() != "":
        try:
            parsed_due_day = int(str(due_day).strip())
        except ValueError as exc:
            raise ServiceValidationError("Due day must be a number between 1 and 31.") from exc
        if parsed_due_day < 1 or parsed_due_day > 31:
            raise ServiceValidationError("Due day must be between 1 and 31.")

    item = WealthItem(
        user_id=user_id,
        name=clean_name,
        item_type=normalized_type,
        category=clean_category,
        amount=clean_amount,
        due_day=parsed_due_day,
        notes=(notes or "").strip()[:1000] or None,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def delete_wealth_item(db: Session, user_id: int, item_id: int) -> bool:
    item = db.scalar(
        select(WealthItem).where(WealthItem.id == item_id, WealthItem.user_id == user_id)
    )
    if item is None:
        return False
    db.delete(item)
    db.commit()
    return True


def get_wealth_overview(db: Session, user_id: int) -> dict[str, Any]:
    items = list(
        db.scalars(
            select(WealthItem)
            .where(WealthItem.user_id == user_id)
            .order_by(WealthItem.amount.desc(), WealthItem.id.desc())
        ).all()
    )

    assets = [i for i in items if i.item_type == "asset"]
    liabilities = [i for i in items if i.item_type == "liability"]

    zero = Decimal("0.00")
    total_assets = sum((Decimal(i.amount) for i in assets), zero)
    total_liabilities = sum((Decimal(i.amount) for i in liabilities), zero)
    net_worth = total_assets - total_liabilities
    combined = total_assets + total_liabilities

    if combined > zero:
        asset_share_pct = round(float((total_assets / combined) * Decimal("100")), 1)
        # Mirrors landing.html balance beam physics: negative tilts left toward Assets, positive tilts right toward Liabilities
        diff_ratio = float((total_liabilities - total_assets) / combined)
        beam_tilt_deg = round(max(-14.0, min(14.0, diff_ratio * 14.0)), 1)
    else:
        asset_share_pct = 50.0
        beam_tilt_deg = 0.0

    if total_assets > total_liabilities:
        verdict = "Asset-Driven Freedom"
        verdict_tone = "emerald"
    elif total_liabilities > total_assets:
        verdict = "Liability Bill Risk"
        verdict_tone = "danger"
    else:
        verdict = "Balanced Start"
        verdict_tone = "gold"

    return {
        "assets": assets,
        "liabilities": liabilities,
        "total_assets": total_assets,
        "total_liabilities": total_liabilities,
        "net_worth": net_worth,
        "asset_share_pct": asset_share_pct,
        "beam_tilt_deg": beam_tilt_deg,
        "verdict": verdict,
        "verdict_tone": verdict_tone,
    }


def get_ebi_dashboard_summary(
    db: Session,
    user: User,
    month: str | None = None,
) -> dict[str, Any]:
    target_month = validate_month_key(month)
    expenses_data = summarize_month_expenses(db, user_id=user.id, month=target_month)
    budgets_data = get_budget_status_list(db, user_id=user.id, month=target_month)
    wealth_data = get_wealth_overview(db, user_id=user.id)

    zero = Decimal("0.00")
    total_outflow = expenses_data["total_outflow"]
    exp_amt = expenses_data["expense_bucket_total"]
    bud_amt = expenses_data["budget_bucket_total"]
    inv_amt = expenses_data["invest_bucket_total"]

    if total_outflow > zero:
        expense_pct = round(float((exp_amt / total_outflow) * Decimal("100")), 1)
        budget_pct = round(float((bud_amt / total_outflow) * Decimal("100")), 1)
        invest_pct = round(float((inv_amt / total_outflow) * Decimal("100")), 1)
    else:
        expense_pct = 0.0
        budget_pct = 0.0
        invest_pct = 0.0

    income = Decimal(user.monthly_income or zero)
    monthly_surplus = income - expenses_data["non_invest_spend"] if income > zero else zero

    # Compute qualitative Finamo Health Score (0..100)
    score = 55
    if wealth_data["net_worth"] > zero:
        score += 20
    elif wealth_data["net_worth"] < zero:
        score -= 15
    if inv_amt > zero:
        score += 15
    if budgets_data["exceeded_count"] > 0:
        score -= min(25, budgets_data["exceeded_count"] * 10)
    elif len(budgets_data["items"]) > 0:
        score += 10
    health_score = max(10, min(100, score))

    pro_mode = health_score >= 65 and budgets_data["exceeded_count"] == 0

    return {
        "month": target_month,
        "monthly_income": income,
        "monthly_surplus": monthly_surplus,
        "expenses": expenses_data,
        "budgets": budgets_data,
        "wealth": wealth_data,
        "ebi_split": {
            "expense_pct": expense_pct,
            "budget_pct": budget_pct,
            "invest_pct": invest_pct,
        },
        "health_score": health_score,
        "trajectory_mode": "Finamo Pro Mode" if pro_mode else "Bill Watch Mode",
        "is_pro_mode": pro_mode,
    }
