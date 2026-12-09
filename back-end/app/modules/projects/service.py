from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import utc_now
from app.core.errors import ConflictError, NotFoundError
from app.core.storage import AudioStorage
from app.modules.projects.models import Project
from app.modules.projects.schemas import ProjectCreate, ProjectUpdate
from app.modules.users.models import User


class ProjectService:
    def __init__(self, db: Session, storage: AudioStorage) -> None:
        self.db = db
        self.storage = storage

    def list_for_user(self, user: User) -> list[Project]:
        statement = select(Project).where(Project.user_id == user.id).order_by(Project.created_at)
        return list(self.db.scalars(statement))

    def get(self, user: User, project_id: str) -> Project:
        project = self.db.get(Project, project_id)
        if project is None or project.user_id != user.id:
            raise NotFoundError("Project not found")
        return project

    def create(self, user: User, payload: ProjectCreate) -> Project:
        data = payload.model_dump(exclude_none=True)
        if "id" in data and self.db.get(Project, data["id"]) is not None:
            raise ConflictError("Project id already exists")
        project = Project(user_id=user.id, **data)
        self.db.add(project)
        try:
            self.db.commit()
        except IntegrityError:
            self.db.rollback()
            raise ConflictError("Project id already exists") from None
        return project

    def update(self, user: User, project_id: str, payload: ProjectUpdate) -> Project:
        project = self.get(user, project_id)
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(project, field, value)
        project.updated_at = utc_now()
        self.db.commit()
        return project

    def delete(self, user: User, project_id: str) -> None:
        project = self.get(user, project_id)
        track_ids = project.track_ids
        self.db.delete(project)
        self.db.commit()
        self.storage.delete_many(user.id, track_ids)
