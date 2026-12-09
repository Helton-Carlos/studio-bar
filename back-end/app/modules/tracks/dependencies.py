from typing import Annotated

from fastapi import Depends

from app.core.dependencies import DbDep, SettingsDep, StorageDep
from app.modules.projects.dependencies import ProjectServiceDep
from app.modules.tracks.service import TrackService


def get_track_service(
    db: DbDep,
    storage: StorageDep,
    settings: SettingsDep,
    projects: ProjectServiceDep,
) -> TrackService:
    return TrackService(db, storage, settings, projects)


TrackServiceDep = Annotated[TrackService, Depends(get_track_service)]
