from sqlalchemy.orm import Session

from app.core.errors import NotFoundError
from app.models import Project, Track
from app.modules.users.models import User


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
