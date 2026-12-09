from fastapi import APIRouter, Response, status

from app.modules.auth.dependencies import CurrentUser
from app.modules.tracks.dependencies import TrackServiceDep
from app.modules.tracks.models import Track
from app.modules.tracks.schemas import TrackCreate, TrackOut, TrackUpdate

router = APIRouter(tags=["tracks"])


@router.get("/projects/{project_id}/tracks", response_model=list[TrackOut])
def list_tracks(project_id: str, user: CurrentUser, service: TrackServiceDep) -> list[Track]:
    return service.list_for_project(user, project_id)


@router.post(
    "/projects/{project_id}/tracks",
    response_model=TrackOut,
    status_code=status.HTTP_201_CREATED,
)
def create_track(
    project_id: str,
    payload: TrackCreate,
    user: CurrentUser,
    service: TrackServiceDep,
) -> Track:
    return service.create(user, project_id, payload)


@router.get("/tracks/{track_id}", response_model=TrackOut)
def read_track(track_id: str, user: CurrentUser, service: TrackServiceDep) -> Track:
    return service.get(user, track_id)


@router.put("/tracks/{track_id}", response_model=TrackOut)
def update_track(
    track_id: str,
    payload: TrackUpdate,
    user: CurrentUser,
    service: TrackServiceDep,
) -> Track:
    return service.update(user, track_id, payload)


@router.delete("/tracks/{track_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_track(track_id: str, user: CurrentUser, service: TrackServiceDep) -> Response:
    service.delete(user, track_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
