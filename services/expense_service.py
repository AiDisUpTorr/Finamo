import calendar
import re
from datetime import date
from decimal import Decimal, InvalidOperation
from typing import Any

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from database.models import EBI_BUCKETS, EXPENSE_CATEGORIES, PAYMENT_METHODS, Expense
from services import ServiceValidationError

MONTH_RE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")


def current_month_key() -> str:
    return date.today().strftime("%Y-%m")


def validate_month_key(month: str | None) -> str:
    cleaned = (month or "").strip() or current_month_key()
    if not MONTH_RE.match(cleaned):
        raise ServiceValidationError("Month must be in YYYY-MM format.")
    return cleaned


def month_date_bounds(month: str) -> tuple[date, date]:
    valid_month = validate_month_key(month)
    year_str, month_str = valid_month.split("-")
    year, mon = int(year_str), int(month_str)
    last_day = calendar.monthrange(year, mon)[1]
    return date(year, mon, 1), date(year, mon, last_day)


def parse_positive_amount(
    raw_amount: Decimal | float | int | str,
    field_label: str = "Amount",
) -> Decimal:
    try:
        val = Decimal(str(raw_amount).strip()).quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError, TypeError) as exc:
        raise ServiceValidationError(f"{field_label} must be a valid number.") from exc

    if val <= Decimal("0.00"):
        raise ServiceValidationError(f"{field_label} must be greater than zero.")
    if val > Decimal("999999999.99"):
        raise ServiceValidationError(f"{field_label} exceeds maximum supported value.")
    return val


def parse_expense_date(raw_date: date | str | None) -> date:
    if isinstance(raw_date, date):
        return raw_date
    cleaned = (raw_date or "").strip()
    if not cleaned:
        return date.today()
    try:
        return date.fromisoformat(cleaned)
    except ValueError as exc:
        raise ServiceValidationError("Date must be in YYYY-MM-DD format.") from exc


def list_expenses(
    db: Session,
    user_id: int,
    month: str | None = None,
    category: str | None = None,
    ebi_bucket: str | None = None,
    q: str | None = None,
    limit: int | None = None,
) -> list[Expense]:
    stmt = select(Expense).where(Expense.user_id == user_id)

    if month:
        start_d, end_d = month_date_bounds(month)
        stmt = stmt.where(Expense.expense_date >= start_d, Expense.expense_date <= end_d)

    if category and category.strip():
        stmt = stmt.where(Expense.category == category.strip())

    if ebi_bucket and ebi_bucket.strip():
        stmt = stmt.where(Expense.ebi_bucket == ebi_bucket.strip())

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(or_(Expense.title.ilike(pattern), Expense.notes.ilike(pattern)))

    stmt = stmt.order_by(Expense.expense_date.desc(), Expense.id.desc())
    if limit is not None:
        stmt = stmt.limit(limit)

    return list(db.scalars(stmt).all())


def get_user_expense(db: Session, user_id: int, expense_id: int) -> Expense | None:
    return db.scalar(
        select(Expense).where(Expense.id == expense_id, Expense.user_id == user_id)
    )


def create_expense(
    db: Session,
    user_id: int,
    title: str,
    amount: Decimal | float | int | str,
    category: str,
    ebi_bucket: str = "Expense",
    payment_method: str = "UPI",
    expense_date: date | str | None = None,
    is_recurring: bool = False,
    notes: str | None = None,
) -> Expense:
    clean_title = (title or "").strip()
    if not clean_title or len(clean_title) > 160:
        raise ServiceValidationError("Title is required (max 160 characters).")

    if category not in EXPENSE_CATEGORIES:
        raise ServiceValidationError("Please choose a valid category.")

    if ebi_bucket not in EBI_BUCKETS:
        raise ServiceValidationError("Please choose a valid EBI bucket (Expense, Budget, or Invest).")

    clean_method = payment_method if payment_method in PAYMENT_METHODS else "UPI"
    clean_amount = parse_positive_amount(amount, "Expense amount")
    clean_date = parse_expense_date(expense_date)
    clean_notes = (notes or "").strip()[:1000] or None

    expense = Expense(
        user_id=user_id,
        title=clean_title,
        amount=clean_amount,
        category=category,
        ebi_bucket=ebi_bucket,
        payment_method=clean_method,
        expense_date=clean_date,
        is_recurring=bool(is_recurring),
        notes=clean_notes,
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)
    return expense


def update_expense(
    db: Session,
    user_id: int,
    expense_id: int,
    title: str,
    amount: Decimal | float | int | str,
    category: str,
    ebi_bucket: str = "Expense",
    payment_method: str = "UPI",
    expense_date: date | str | None = None,
    is_recurring: bool = False,
    notes: str | None = None,
) -> Expense | None:
    expense = get_user_expense(db, user_id, expense_id)
    if expense is None:
        return None

    clean_title = (title or "").strip()
    if not clean_title or len(clean_title) > 160:
        raise ServiceValidationError("Title is required (max 160 characters).")
    if category not in EXPENSE_CATEGORIES:
        raise ServiceValidationError("Please choose a valid category.")
    if ebi_bucket not in EBI_BUCKETS:
        raise ServiceValidationError("Please choose a valid EBI bucket.")

    expense.title = clean_title
    expense.amount = parse_positive_amount(amount, "Expense amount")
    expense.category = category
    expense.ebi_bucket = ebi_bucket
    expense.payment_method = payment_method if payment_method in PAYMENT_METHODS else "UPI"
    expense.expense_date = parse_expense_date(expense_date)
    expense.is_recurring = bool(is_recurring)
    expense.notes = (notes or "").strip()[:1000] or None

    db.commit()
    db.refresh(expense)
    return expense


def delete_expense(db: Session, user_id: int, expense_id: int) -> bool:
    expense = get_user_expense(db, user_id, expense_id)
    if expense is None:
        return False
    db.delete(expense)
    db.commit()
    return True


def summarize_month_expenses(
    db: Session,
    user_id: int,
    month: str | None = None,
) -> dict[str, Any]:
    target_month = validate_month_key(month)
    items = list_expenses(db, user_id=user_id, month=target_month)

    zero = Decimal("0.00")
    total_outflow = zero
    expense_bucket = zero
    budget_bucket = zero
    invest_bucket = zero
    recurring_total = zero
    by_category: dict[str, Decimal] = {}

    for item in items:
        amt = Decimal(item.amount)
        total_outflow += amt
        if item.ebi_bucket == "Invest":
            invest_bucket += amt
        elif item.ebi_bucket == "Budget":
            budget_bucket += amt
        else:
            expense_bucket += amt

        if item.is_recurring:
            recurring_total += amt

        by_category[item.category] = by_category.get(item.category, zero) + amt

    sorted_categories = sorted(by_category.items(), key=lambda kv: kv[1], reverse=True)
    non_invest_spend = expense_bucket + budget_bucket

    return {
        "month": target_month,
        "count": len(items),
        "total_outflow": total_outflow,
        "non_invest_spend": non_invest_spend,
        "expense_bucket_total": expense_bucket,
        "budget_bucket_total": budget_bucket,
        "invest_bucket_total": invest_bucket,
        "recurring_total": recurring_total,
        "by_category": dict(sorted_categories),
    }
