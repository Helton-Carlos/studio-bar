from fastapi import APIRouter, Request, Response, status
from fastapi.responses import FileResponse

from app.modules.audio.dependencies import AudioServiceDep
from app.modules.auth.dependencies import CurrentUser
from app.modules.tracks.models import Track
from app.modules.tracks.schemas import TrackOut

router = APIRouter(tags=["audio"])


@router.put("/tracks/{track_id}/audio", response_model=TrackOut)
async def upload_audio(
    track_id: str,
    request: Request,
    user: CurrentUser,
    service: AudioServiceDep,
) -> Track:
    return await service.upload(
        user,
        track_id,
        request.headers.get("content-type"),
        request.headers.get("content-length"),
        request.stream(),
    )


@router.get("/tracks/{track_id}/audio")
def download_audio(track_id: str, user: CurrentUser, service: AudioServiceDep) -> FileResponse:
    path, media_type = service.locate(user, track_id)
    return FileResponse(path, media_type=media_type, headers={"Cache-Control": "private, no-store"})


@router.delete("/tracks/{track_id}/audio", status_code=status.HTTP_204_NO_CONTENT)
def delete_audio(track_id: str, user: CurrentUser, service: AudioServiceDep) -> Response:
    service.delete(user, track_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
