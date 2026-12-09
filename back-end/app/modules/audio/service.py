import uuid
from collections.abc import AsyncIterator
from pathlib import Path

from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.errors import (
    BadRequestError,
    NotFoundError,
    PayloadTooLargeError,
    UnsupportedMediaTypeError,
)
from app.core.storage import AudioStorage
from app.modules.audio.sniffing import (
    ALLOWED_CONTENT_TYPES,
    HEADER_BYTES,
    normalize_declared_type,
    sniff_content_type,
)
from app.modules.tracks.models import Track
from app.modules.tracks.service import TrackService
from app.modules.users.models import User


class AudioService:
    def __init__(
        self,
        db: Session,
        storage: AudioStorage,
        settings: Settings,
        tracks: TrackService,
    ) -> None:
        self.db = db
        self.storage = storage
        self.settings = settings
        self.tracks = tracks

    def too_large(self) -> PayloadTooLargeError:
        return PayloadTooLargeError(f"Audio exceeds the limit of {self.settings.max_audio_bytes} bytes")

    async def upload(
        self,
        user: User,
        track_id: str,
        content_type: str | None,
        content_length: str | None,
        stream: AsyncIterator[bytes],
    ) -> Track:
        track = self.tracks.get(user, track_id)
        declared = normalize_declared_type(content_type)
        if declared not in ALLOWED_CONTENT_TYPES:
            raise UnsupportedMediaTypeError("Unsupported audio type")
        limit = self.settings.max_audio_bytes
        if content_length is not None and content_length.isdigit() and int(content_length) > limit:
            raise self.too_large()

        target = self.storage.path_for(user.id, track.id)
        target.parent.mkdir(parents=True, exist_ok=True)
        partial = target.with_name(f"{target.name}.{uuid.uuid4().hex}.part")
        size = 0
        header = b""
        try:
            with partial.open("wb") as handle:
                async for chunk in stream:
                    size += len(chunk)
                    if size > limit:
                        raise self.too_large()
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
        self.db.commit()
        return track

    def locate(self, user: User, track_id: str) -> tuple[Path, str]:
        track = self.tracks.get(user, track_id)
        if not track.has_audio or track.audio_content_type is None or not self.storage.exists(user.id, track.id):
            raise NotFoundError("Audio not found")
        return self.storage.path_for(user.id, track.id), track.audio_content_type

    def delete(self, user: User, track_id: str) -> None:
        track = self.tracks.get(user, track_id)
        self.storage.delete(user.id, track.id)
        track.audio_size = None
        track.audio_content_type = None
        self.db.commit()
