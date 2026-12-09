from fastapi import APIRouter, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.core.errors import ConflictError
from app.core.dependencies import DbDep, StorageDep
from app.modules.auth.dependencies import CurrentUser
from app.deps import get_owned_project
from app.core.database import utc_now
from app.models import Project
from app.schemas import ProjectCreate, ProjectOut, ProjectUpdate

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("", response_model=list[ProjectOut])
def list_projects(user: CurrentUser, db: DbDep) -> list[Project]:
    statement = select(Project).where(Project.user_id == user.id).order_by(Project.created_at)
    return list(db.scalars(statement))


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(payload: ProjectCreate, user: CurrentUser, db: DbDep) -> Project:
    data = payload.model_dump(exclude_none=True)
    if "id" in data and db.get(Project, data["id"]) is not None:
        raise ConflictError("Project id already exists")
    project = Project(user_id=user.id, **data)
    db.add(project)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ConflictError("Project id already exists") from None
    return project


@router.get("/{project_id}", response_model=ProjectOut)
def read_project(project_id: str, user: CurrentUser, db: DbDep) -> Project:
    return get_owned_project(db, user, project_id)


@router.put("/{project_id}", response_model=ProjectOut)
def update_project(project_id: str, payload: ProjectUpdate, user: CurrentUser, db: DbDep) -> Project:
    project = get_owned_project(db, user, project_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(project, field, value)
    project.updated_at = utc_now()
    db.commit()
    return project


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: str, user: CurrentUser, db: DbDep, storage: StorageDep) -> Response:
    project = get_owned_project(db, user, project_id)
    track_ids = project.track_ids
    db.delete(project)
    db.commit()
    storage.delete_many(user.id, track_ids)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
