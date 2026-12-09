import uuid

from fastapi import APIRouter, HTTPException, Request, Response, status
from fastapi.responses import FileResponse

from app.deps import CurrentUser, DbDep, SettingsDep, StorageDep, get_owned_track
from app.schemas import TrackOut
from app.storage import CONTENT_TYPE_EXTENSIONS, HEADER_BYTES, normalize_declared_type, sniff_content_type

router = APIRouter(tags=["audio"])


def too_large(limit: int) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_413_CONTENT_TOO_LARGE,
        detail=f"Audio exceeds the limit of {limit} bytes",
    )


@router.put("/tracks/{track_id}/audio", response_model=TrackOut)
async def upload_audio(
    track_id: str,
    request: Request,
    user: CurrentUser,
    db: DbDep,
    storage: StorageDep,
    settings: SettingsDep,
) -> TrackOut:
    track = get_owned_track(db, user, track_id)
    declared = normalize_declared_type(request.headers.get("content-type"))
    if declared not in CONTENT_TYPE_EXTENSIONS:
        raise HTTPException(status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, detail="Unsupported audio type")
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
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Empty audio body")
        if sniff_content_type(header) != declared:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail="File content does not match the declared audio type",
            )
        partial.replace(target)
    finally:
        partial.unlink(missing_ok=True)

    track.audio_size = size
    track.audio_content_type = declared
    db.commit()
    return TrackOut.model_validate(track)


@router.get("/tracks/{track_id}/audio")
def download_audio(track_id: str, user: CurrentUser, db: DbDep, storage: StorageDep) -> FileResponse:
    track = get_owned_track(db, user, track_id)
    if not track.has_audio or not storage.exists(user.id, track.id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audio not found")
    return FileResponse(
        storage.path_for(user.id, track.id),
        media_type=track.audio_content_type,
        headers={"Cache-Control": "private, no-store"},
    )


@router.delete("/tracks/{track_id}/audio", status_code=status.HTTP_204_NO_CONTENT)
def delete_audio(track_id: str, user: CurrentUser, db: DbDep, storage: StorageDep) -> Response:
    track = get_owned_track(db, user, track_id)
    storage.delete(user.id, track.id)
    track.audio_size = None
    track.audio_content_type = None
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
