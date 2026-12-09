from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.errors import ConflictError, NotFoundError
from app.core.storage import AudioStorage
from app.modules.projects.service import ProjectService
from app.modules.tracks.models import Track
from app.modules.tracks.schemas import TrackCreate, TrackUpdate
from app.modules.users.models import User


class TrackService:
    def __init__(
        self,
        db: Session,
        storage: AudioStorage,
        settings: Settings,
        projects: ProjectService,
    ) -> None:
        self.db = db
        self.storage = storage
        self.settings = settings
        self.projects = projects

    def list_for_project(self, user: User, project_id: str) -> list[Track]:
        return list(self.projects.get(user, project_id).tracks)

    def get(self, user: User, track_id: str) -> Track:
        track = self.db.get(Track, track_id)
        if track is None or track.project.user_id != user.id:
            raise NotFoundError("Track not found")
        return track

    def create(self, user: User, project_id: str, payload: TrackCreate) -> Track:
        project = self.projects.get(user, project_id)
        count = self.db.scalar(select(func.count()).select_from(Track).where(Track.project_id == project.id))
        limit = self.settings.max_tracks_per_project
        if count is not None and count >= limit:
            raise ConflictError(f"A project supports at most {limit} tracks")
        data = payload.model_dump(exclude_none=True)
        data["instrument"] = payload.instrument
        if "id" in data and self.db.get(Track, data["id"]) is not None:
            raise ConflictError("Track id already exists")
        track = Track(project_id=project.id, **data)
        self.db.add(track)
        try:
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            raise ConflictError("Track id already exists") from None
        return track

    def update(self, user: User, track_id: str, payload: TrackUpdate) -> Track:
        track = self.get(user, track_id)
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(track, field, value)
        self.db.commit()
        return track

    def delete(self, user: User, track_id: str) -> None:
        track = self.get(user, track_id)
        self.db.delete(track)
        self.db.commit()
        self.storage.delete(user.id, track.id)
