from sqlalchemy.orm import Session

from app.core.errors import NotFoundError
from app.models import Track
from app.modules.users.models import User


def get_owned_track(db: Session, user: User, track_id: str) -> Track:
    track = db.get(Track, track_id)
    if track is None or track.project.user_id != user.id:
        raise NotFoundError("Track not found")
    return track
