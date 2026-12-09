from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.core.errors import ConflictError, ForbiddenError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_dummy, verify_password
from app.core.dependencies import DbDep, SettingsDep
from app.deps import CurrentUser
from app.models import User
from app.schemas import RegisterRequest, TokenOut, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: DbDep, settings: SettingsDep) -> User:
    if not settings.allow_registration:
        raise ForbiddenError("Registration is disabled")
    if db.scalar(select(User).where(User.email == payload.email)) is not None:
        raise ConflictError("Email already registered")
    user = User(email=payload.email, password_hash=hash_password(payload.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ConflictError("Email already registered") from None
    return user


@router.post("/login", response_model=TokenOut)
def login(form: Annotated[OAuth2PasswordRequestForm, Depends()], db: DbDep, settings: SettingsDep) -> TokenOut:
    user = db.scalar(select(User).where(User.email == form.username.strip().lower()))
    if user is None:
        verify_dummy(form.password)
    if user is None or not verify_password(form.password, user.password_hash):
        raise UnauthorizedError("Incorrect email or password")
    token = create_access_token(user.id, settings.secret_key, settings.access_token_minutes)
    return TokenOut(access_token=token)


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser) -> User:
    return user
