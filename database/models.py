from datetime import date, datetime, timezone
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

EXPENSE_CATEGORIES: tuple[str, ...] = (
    "Food & Dining",
    "Housing & Utilities",
    "Transport",
    "Subscriptions",
    "Shopping",
    "Healthcare",
    "Education & Skills",
    "Investments & SIP",
    "Debt & EMI",
    "Other",
)

EBI_BUCKETS: tuple[str, ...] = ("Expense", "Budget", "Invest")

PAYMENT_METHODS: tuple[str, ...] = (
    "UPI",
    "Debit Card",
    "Credit Card",
    "Bank Transfer",
    "Cash",
    "Auto-Debit",
)

ASSET_CATEGORIES: tuple[str, ...] = (
    "Emergency Reserve",
    "Index & Equity Portfolio",
    "Fixed Deposit / Debt",
    "Real Estate / Property",
    "Skill & Business Capital",
    "Cash & Bank Balance",
)

LIABILITY_CATEGORIES: tuple[str, ...] = (
    "Credit Card Carryover",
    "Home / Personal EMI",
    "Overdue Utility Bills",
    "Recurring Subscriptions",
    "Education / Vehicle Loan",
    "Other Liability",
)

SUPPORTED_CURRENCIES: tuple[str, ...] = ("₹", "$", "€", "£", "¥")


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)

    oauth_provider: Mapped[str | None] = mapped_column(String(32), nullable=True)
    oauth_sub: Mapped[str | None] = mapped_column(String(255), nullable=True)

    monthly_income: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=Decimal("0.00")
    )
    currency: Mapped[str] = mapped_column(String(8), nullable=False, default="₹")
    ebi_focus: Mapped[str] = mapped_column(String(24), nullable=False, default="Expense")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now
    )

    expenses: Mapped[list["Expense"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    budgets: Mapped[list["Budget"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    wealth_items: Mapped[list["WealthItem"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )


class Expense(Base):
    __tablename__ = "expenses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    category: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    ebi_bucket: Mapped[str] = mapped_column(String(24), nullable=False, default="Expense")
    payment_method: Mapped[str] = mapped_column(String(48), nullable=False, default="UPI")
    expense_date: Mapped[date] = mapped_column(Date, index=True, nullable=False)
    is_recurring: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now
    )

    user: Mapped["User"] = relationship(back_populates="expenses")


class Budget(Base):
    __tablename__ = "budgets"
    __table_args__ = (
        UniqueConstraint("user_id", "category", "month", name="uq_user_category_month"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    month: Mapped[str] = mapped_column(String(7), index=True, nullable=False)  # YYYY-MM
    limit_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    alert_threshold_pct: Mapped[int] = mapped_column(Integer, nullable=False, default=80)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now
    )

    user: Mapped["User"] = relationship(back_populates="budgets")


class WealthItem(Base):
    __tablename__ = "wealth_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    item_type: Mapped[str] = mapped_column(String(24), index=True, nullable=False)  # asset | liability
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    due_day: Mapped[int | None] = mapped_column(Integer, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now
    )

    user: Mapped["User"] = relationship(back_populates="wealth_items")
