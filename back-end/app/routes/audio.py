import uuid

from fastapi import APIRouter, Request, Response, status
from fastapi.responses import FileResponse

from app.core.errors import (
    BadRequestError,
    NotFoundError,
    PayloadTooLargeError,
    UnsupportedMediaTypeError,
)
from app.core.dependencies import DbDep, SettingsDep, StorageDep
from app.modules.auth.dependencies import CurrentUser
from app.modules.tracks.dependencies import TrackServiceDep
from app.modules.tracks.schemas import TrackOut
from app.modules.audio.sniffing import ALLOWED_CONTENT_TYPES, HEADER_BYTES, normalize_declared_type, sniff_content_type

router = APIRouter(tags=["audio"])


def too_large(limit: int) -> PayloadTooLargeError:
    return PayloadTooLargeError(f"Audio exceeds the limit of {limit} bytes")


@router.put("/tracks/{track_id}/audio", response_model=TrackOut)
async def upload_audio(
    track_id: str,
    request: Request,
    user: CurrentUser,
    tracks: TrackServiceDep,
    db: DbDep,
    storage: StorageDep,
    settings: SettingsDep,
) -> TrackOut:
    track = tracks.get(user, track_id)
    declared = normalize_declared_type(request.headers.get("content-type"))
    if declared not in ALLOWED_CONTENT_TYPES:
        raise UnsupportedMediaTypeError("Unsupported audio type")
    length = request.headers.get("content-length")
    if length is not None and length.isdigit() and int(length) > settings.max_audio_bytes:
        raise too_large(settings.max_audio_bytes)

    target = storage.path_for(user.id, track.id)
    target.parent.mkdir(parents=True, exist_ok=True)
    partial = target.with_name(f"{target.name}.{uuid.uuid4().hex}.part")
    size = 0
    header = b""
    try:
        with partial.open("wb") as handle:
            async for chunk in request.stream():
                size += len(chunk)
                if size > settings.max_audio_bytes:
                    raise too_large(settings.max_audio_bytes)
                if len(header) < HEADER_BYTES:
                    header += chunk[: HEADER_BYTES - len(header)]
                handle.write(chunk)
        if size == 0:
            raise BadRequestError("Empty audio body")
        if sniff_content_type(header) != declared:
            raise UnsupportedMediaTypeError("File content does not match the declared audio type")
        partial.replace(target)
    finally:
        partial.unlink(missing_ok=True)

    track.audio_size = size
    track.audio_content_type = declared
    db.commit()
    return TrackOut.model_validate(track)


@router.get("/tracks/{track_id}/audio")
def download_audio(track_id: str, user: CurrentUser, tracks: TrackServiceDep, db: DbDep, storage: StorageDep) -> FileResponse:
    track = tracks.get(user, track_id)
    if not track.has_audio or not storage.exists(user.id, track.id):
        raise NotFoundError("Audio not found")
    return FileResponse(
        storage.path_for(user.id, track.id),
        media_type=track.audio_content_type,
        headers={"Cache-Control": "private, no-store"},
    )


@router.delete("/tracks/{track_id}/audio", status_code=status.HTTP_204_NO_CONTENT)
def delete_audio(track_id: str, user: CurrentUser, tracks: TrackServiceDep, db: DbDep, storage: StorageDep) -> Response:
    track = tracks.get(user, track_id)
    storage.delete(user.id, track.id)
    track.audio_size = None
    track.audio_content_type = None
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
