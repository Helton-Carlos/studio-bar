from typing import Annotated

from fastapi import Depends

from app.core.dependencies import DbDep, SettingsDep, StorageDep
from app.modules.audio.service import AudioService
from app.modules.tracks.dependencies import TrackServiceDep


def get_audio_service(
    db: DbDep,
    storage: StorageDep,
    settings: SettingsDep,
    tracks: TrackServiceDep,
) -> AudioService:
    return AudioService(db, storage, settings, tracks)


AudioServiceDep = Annotated[AudioService, Depends(get_audio_service)]
