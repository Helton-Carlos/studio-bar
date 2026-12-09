from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.security import OAuth2PasswordRequestForm

from app.modules.auth.dependencies import AuthServiceDep, CurrentUser
from app.modules.auth.schemas import RegisterRequest, TokenOut
from app.modules.users.models import User
from app.modules.users.schemas import UserOut

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, service: AuthServiceDep) -> User:
    return service.register(payload)


@router.post("/login", response_model=TokenOut)
def login(form: Annotated[OAuth2PasswordRequestForm, Depends()], service: AuthServiceDep) -> TokenOut:
    return service.login(form.username, form.password)


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser) -> User:
    return user
