from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.errors import ConflictError, ForbiddenError, UnauthorizedError
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_dummy,
    verify_password,
)
from app.modules.auth.schemas import RegisterRequest, TokenOut
from app.modules.users.models import User


class AuthService:
    def __init__(self, db: Session, settings: Settings) -> None:
        self.db = db
        self.settings = settings

    def register(self, payload: RegisterRequest) -> User:
        if not self.settings.allow_registration:
            raise ForbiddenError("Registration is disabled")
        if self.db.scalar(select(User).where(User.email == payload.email)) is not None:
            raise ConflictError("Email already registered")
        user = User(email=payload.email, password_hash=hash_password(payload.password))
        self.db.add(user)
        try:
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            raise ConflictError("Email already registered") from None
        return user

    def login(self, email: str, password: str) -> TokenOut:
        user = self.db.scalar(select(User).where(User.email == email.strip().lower()))
        if user is None:
            verify_dummy(password)
        if user is None or not verify_password(password, user.password_hash):
            raise UnauthorizedError("Incorrect email or password")
        token = create_access_token(user.id, self.settings.secret_key, self.settings.access_token_minutes)
        return TokenOut(access_token=token)

    def user_from_token(self, token: str) -> User:
        user_id = decode_access_token(token, self.settings.secret_key)
        user = self.db.get(User, user_id) if user_id else None
        if user is None:
            raise UnauthorizedError("Invalid or expired token")
        return user
