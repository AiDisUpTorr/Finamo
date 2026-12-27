from decimal import Decimal, InvalidOperation

from sqlalchemy import select
from sqlalchemy.orm import Session

from database.models import EBI_BUCKETS, SUPPORTED_CURRENCIES, User
from security.auth import hash_password, verify_password
from services import ServiceValidationError


def _normalize_email(email: str) -> str:
    cleaned = (email or "").strip().lower()
    if not cleaned or "@" not in cleaned or "." not in cleaned.split("@")[-1]:
        raise ServiceValidationError("Please enter a valid email address.")
    if len(cleaned) > 255:
        raise ServiceValidationError("Email address is too long.")
    return cleaned


def _validate_name(name: str) -> str:
    cleaned = (name or "").strip()
    if len(cleaned) < 2:
        raise ServiceValidationError("Full name must be at least 2 characters.")
    if len(cleaned) > 120:
        raise ServiceValidationError("Full name cannot exceed 120 characters.")
    return cleaned


def _validate_password(password: str) -> str:
    if not password or len(password) < 8:
        raise ServiceValidationError("Password must be at least 8 characters long.")
    if len(password) > 128:
        raise ServiceValidationError("Password cannot exceed 128 characters.")
    return password


def register_user(
    db: Session,
    name: str,
    email: str,
    password: str,
    ebi_focus: str = "Expense",
) -> User:
    clean_name = _validate_name(name)
    clean_email = _normalize_email(email)
    clean_password = _validate_password(password)
    focus = ebi_focus if ebi_focus in EBI_BUCKETS else "Expense"

    existing = db.scalar(select(User).where(User.email == clean_email))
    if existing is not None:
        raise ServiceValidationError("An account with this email already exists.")

    user = User(
        name=clean_name,
        email=clean_email,
        password_hash=hash_password(clean_password),
        ebi_focus=focus,
        currency="₹",
        monthly_income=Decimal("0.00"),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(db: Session, email: str, password: str) -> User | None:
    cleaned_email = (email or "").strip().lower()
    if not cleaned_email or not password:
        return None
    user = db.scalar(select(User).where(User.email == cleaned_email))
    if user is None:
        return None
    if not verify_password(password, user.password_hash):
        return None
    return user


def get_or_create_oauth_user(
    db: Session,
    provider: str,
    oauth_sub: str,
    email: str,
    name: str,
) -> User:
    clean_email = _normalize_email(email)
    clean_name = (name or clean_email.split("@")[0]).strip()[:120] or "Finamo Member"

    if oauth_sub:
        linked = db.scalar(
            select(User).where(
                User.oauth_provider == provider,
                User.oauth_sub == oauth_sub,
            )
        )
        if linked is not None:
            return linked

    by_email = db.scalar(select(User).where(User.email == clean_email))
    if by_email is not None:
        if not by_email.oauth_provider:
            by_email.oauth_provider = provider
            by_email.oauth_sub = oauth_sub
            db.commit()
            db.refresh(by_email)
        return by_email

    user = User(
        name=clean_name,
        email=clean_email,
        password_hash=None,
        oauth_provider=provider,
        oauth_sub=oauth_sub,
        ebi_focus="Expense",
        currency="₹",
        monthly_income=Decimal("0.00"),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def update_user_profile(
    db: Session,
    user: User,
    name: str,
    currency: str,
    monthly_income: Decimal | float | int | str,
    ebi_focus: str,
) -> User:
    user.name = _validate_name(name)
    if currency not in SUPPORTED_CURRENCIES:
        raise ServiceValidationError("Unsupported currency selected.")
    user.currency = currency

    if ebi_focus not in EBI_BUCKETS:
        raise ServiceValidationError("Invalid EBI focus selected.")
    user.ebi_focus = ebi_focus

    try:
        income_val = Decimal(str(monthly_income or "0").strip()).quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError) as exc:
        raise ServiceValidationError("Monthly income must be a valid number.") from exc

    if income_val < Decimal("0.00") or income_val > Decimal("999999999.99"):
        raise ServiceValidationError("Monthly income must be between 0 and 999,999,999.99.")

    user.monthly_income = income_val
    db.commit()
    db.refresh(user)
    return user


def change_user_password(
    db: Session,
    user: User,
    current_password: str | None,
    new_password: str,
) -> User:
    if user.password_hash:
        if not current_password or not verify_password(current_password, user.password_hash):
            raise ServiceValidationError("Current password is incorrect.")
    clean_new = _validate_password(new_password)
    user.password_hash = hash_password(clean_new)
    db.commit()
    db.refresh(user)
    return user
