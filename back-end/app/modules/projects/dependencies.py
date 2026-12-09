from typing import Annotated

from fastapi import Depends

from app.core.dependencies import DbDep, StorageDep
from app.modules.projects.service import ProjectService


def get_project_service(db: DbDep, storage: StorageDep) -> ProjectService:
    return ProjectService(db, storage)


ProjectServiceDep = Annotated[ProjectService, Depends(get_project_service)]
