from fastapi import APIRouter, Response, status

from app.modules.auth.dependencies import CurrentUser
from app.modules.projects.dependencies import ProjectServiceDep
from app.modules.projects.models import Project
from app.modules.projects.schemas import ProjectCreate, ProjectOut, ProjectUpdate

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("", response_model=list[ProjectOut])
def list_projects(user: CurrentUser, service: ProjectServiceDep) -> list[Project]:
    return service.list_for_user(user)


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(payload: ProjectCreate, user: CurrentUser, service: ProjectServiceDep) -> Project:
    return service.create(user, payload)


@router.get("/{project_id}", response_model=ProjectOut)
def read_project(project_id: str, user: CurrentUser, service: ProjectServiceDep) -> Project:
    return service.get(user, project_id)


@router.put("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: str,
    payload: ProjectUpdate,
    user: CurrentUser,
    service: ProjectServiceDep,
) -> Project:
    return service.update(user, project_id, payload)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: str, user: CurrentUser, service: ProjectServiceDep) -> Response:
    service.delete(user, project_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
