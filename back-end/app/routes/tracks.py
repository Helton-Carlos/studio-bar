from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.deps import CurrentUser, DbDep, SettingsDep, StorageDep, get_owned_project, get_owned_track
from app.models import Track
from app.schemas import TrackCreate, TrackOut, TrackUpdate

router = APIRouter(tags=["tracks"])


@router.get("/projects/{project_id}/tracks", response_model=list[TrackOut])
def list_tracks(project_id: str, user: CurrentUser, db: DbDep) -> list[Track]:
    return list(get_owned_project(db, user, project_id).tracks)


@router.post(
    "/projects/{project_id}/tracks",
    response_model=TrackOut,
    status_code=status.HTTP_201_CREATED,
)
def create_track(
    project_id: str,
    payload: TrackCreate,
    user: CurrentUser,
    db: DbDep,
    settings: SettingsDep,
) -> Track:
    project = get_owned_project(db, user, project_id)
    count = db.scalar(select(func.count()).select_from(Track).where(Track.project_id == project.id))
    if count is not None and count >= settings.max_tracks_per_project:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A project supports at most {settings.max_tracks_per_project} tracks",
        )
    data = payload.model_dump(exclude_none=True)
    data["instrument"] = payload.instrument
    if "id" in data and db.get(Track, data["id"]) is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Track id already exists")
    track = Track(project_id=project.id, **data)
    db.add(track)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Track id already exists") from None
    return track


@router.get("/tracks/{track_id}", response_model=TrackOut)
def read_track(track_id: str, user: CurrentUser, db: DbDep) -> Track:
    return get_owned_track(db, user, track_id)


@router.put("/tracks/{track_id}", response_model=TrackOut)
def update_track(track_id: str, payload: TrackUpdate, user: CurrentUser, db: DbDep) -> Track:
    track = get_owned_track(db, user, track_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(track, field, value)
    db.commit()
    return track


@router.delete("/tracks/{track_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_track(track_id: str, user: CurrentUser, db: DbDep, storage: StorageDep) -> Response:
    track = get_owned_track(db, user, track_id)
    db.delete(track)
    db.commit()
    storage.delete(user.id, track_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
