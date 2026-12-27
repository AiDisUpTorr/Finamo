from collections.abc import Generator
from datetime import date
from decimal import Decimal

from sqlalchemy import Engine, create_engine, event, select, text
from sqlalchemy.orm import Session, sessionmaker

from config import get_settings
from database.models import Base, Budget, Expense, User, WealthItem


def build_engine(database_url: str | None = None) -> Engine:
    url = database_url or get_settings().normalized_database_url
    is_sqlite = url.startswith("sqlite")

    connect_args = {"check_same_thread": False} if is_sqlite else {}
    engine_kwargs: dict = {
        "connect_args": connect_args,
        "future": True,
    }
    if not is_sqlite:
        engine_kwargs["pool_pre_ping"] = True

    eng = create_engine(url, **engine_kwargs)

    if is_sqlite:
        @event.listens_for(eng, "connect")
        def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record) -> None:
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return eng


engine = build_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a transactional SQLAlchemy Session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db(target_engine: Engine | None = None) -> None:
    """Creates all tables safely (idempotent across SQLite and PostgreSQL)."""
    Base.metadata.create_all(bind=target_engine or engine)


def check_db_health(db: Session) -> bool:
    """Runs a lightweight connectivity check for /health probes."""
    try:
        db.execute(text("SELECT 1"))
        return True
    except Exception:
        return False


def seed_db(
    db: Session | None = None,
    demo_password_hash: str | None = None,
) -> User | None:
    """Inserts sample Finamo EBI data for development if no users exist yet."""
    owns_session = db is None
    session = db or SessionLocal()
    try:
        existing = session.scalar(select(User).limit(1))
        if existing is not None:
            return existing

        today = date.today()
        month_key = today.strftime("%Y-%m")

        demo_user = User(
            name="Nitish Kumar",
            email="demo@finamo.app",
            password_hash=demo_password_hash,
            monthly_income=Decimal("85000.00"),
            currency="₹",
            ebi_focus="Invest",
        )
        session.add(demo_user)
        session.flush()

        session.add_all(
            [
                Expense(
                    user_id=demo_user.id,
                    title="Monthly Grocery & Fresh Produce",
                    amount=Decimal("6400.00"),
                    category="Food & Dining",
                    ebi_bucket="Expense",
                    payment_method="UPI",
                    expense_date=today,
                    is_recurring=False,
                    notes="Weekly staples",
                ),
                Expense(
                    user_id=demo_user.id,
                    title="Apartment Rent & Maintenance",
                    amount=Decimal("22000.00"),
                    category="Housing & Utilities",
                    ebi_bucket="Budget",
                    payment_method="Bank Transfer",
                    expense_date=today,
                    is_recurring=True,
                    notes="Reserved monthly housing commitment",
                ),
                Expense(
                    user_id=demo_user.id,
                    title="Nifty 50 Index SIP",
                    amount=Decimal("15000.00"),
                    category="Investments & SIP",
                    ebi_bucket="Invest",
                    payment_method="Auto-Debit",
                    expense_date=today,
                    is_recurring=True,
                    notes="Long-term compounding SIP",
                ),
            ]
        )

        session.add_all(
            [
                Budget(
                    user_id=demo_user.id,
                    category="Food & Dining",
                    month=month_key,
                    limit_amount=Decimal("10000.00"),
                    alert_threshold_pct=80,
                ),
                Budget(
                    user_id=demo_user.id,
                    category="Housing & Utilities",
                    month=month_key,
                    limit_amount=Decimal("25000.00"),
                    alert_threshold_pct=85,
                ),
            ]
        )

        session.add_all(
            [
                WealthItem(
                    user_id=demo_user.id,
                    name="High-Yield Emergency Reserve",
                    item_type="asset",
                    category="Emergency Reserve",
                    amount=Decimal("180000.00"),
                    notes="6 months essential buffer",
                ),
                WealthItem(
                    user_id=demo_user.id,
                    name="Nifty 50 Index Portfolio",
                    item_type="asset",
                    category="Index & Equity Portfolio",
                    amount=Decimal("320000.00"),
                    notes="Core equity compounding",
                ),
                WealthItem(
                    user_id=demo_user.id,
                    name="Credit Card Statement Balance",
                    item_type="liability",
                    category="Credit Card Carryover",
                    amount=Decimal("14500.00"),
                    due_day=15,
                    notes="Pay in full before due date",
                ),
            ]
        )

        session.commit()
        session.refresh(demo_user)
        return demo_user
    finally:
        if owns_session:
            session.close()
