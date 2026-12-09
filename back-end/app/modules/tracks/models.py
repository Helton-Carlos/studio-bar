from sqlalchemy import JSON, Boolean, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, new_id
from app.modules.projects.models import Project


class Track(Base):
    __tablename__ = "tracks"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=new_id)
    project_id: Mapped[str] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(120))
    color: Mapped[str] = mapped_column(String(7), default="#3b82f6")
    instrument: Mapped[str | None] = mapped_column(String(32), nullable=True)
    effects: Mapped[list] = mapped_column(JSON, default=list)
    clips: Mapped[list] = mapped_column(JSON, default=list)
    volume: Mapped[int] = mapped_column(Integer, default=80)
    pan: Mapped[int] = mapped_column(Integer, default=0)
    mute: Mapped[bool] = mapped_column(Boolean, default=False)
    solo: Mapped[bool] = mapped_column(Boolean, default=False)
    order: Mapped[int] = mapped_column(Integer, default=0)
    audio_size: Mapped[int | None] = mapped_column(Integer, nullable=True)
    audio_content_type: Mapped[str | None] = mapped_column(String(64), nullable=True)

    project: Mapped[Project] = relationship(back_populates="tracks")

    @property
    def has_audio(self) -> bool:
        return self.audio_size is not None
