from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.errors import NotFoundError, UnauthorizedError
from app.core.security import decode_access_token
from app.models import Project, Track, User
from app.storage import AudioStorage

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


def get_settings(request: Request) -> Settings:
    return request.app.state.settings


def get_storage(request: Request) -> AudioStorage:
    return request.app.state.storage


def get_db(request: Request) -> Iterator[Session]:
    session = request.app.state.session_factory()
    try:
        yield session
    finally:
        session.close()


SettingsDep = Annotated[Settings, Depends(get_settings)]
StorageDep = Annotated[AudioStorage, Depends(get_storage)]
DbDep = Annotated[Session, Depends(get_db)]


def get_current_user(token: Annotated[str, Depends(oauth2_scheme)], db: DbDep, settings: SettingsDep) -> User:
    user_id = decode_access_token(token, settings.secret_key)
    user = db.get(User, user_id) if user_id else None
    if user is None:
        raise UnauthorizedError("Invalid or expired token")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def get_owned_project(db: Session, user: User, project_id: str) -> Project:
    project = db.get(Project, project_id)
    if project is None or project.user_id != user.id:
        raise NotFoundError("Project not found")
    return project


def get_owned_track(db: Session, user: User, track_id: str) -> Track:
    track = db.get(Track, track_id)
    if track is None or track.project.user_id != user.id:
        raise NotFoundError("Track not found")
    return track
