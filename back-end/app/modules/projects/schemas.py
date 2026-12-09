from datetime import datetime

from pydantic import Field, field_validator

from app.core.schemas import CamelModel, EntityId, Name


class ProjectBase(CamelModel):
    name: Name
    bpm: int = Field(default=120, ge=60, le=240)
    duration: float = Field(default=0, ge=0)


class ProjectCreate(ProjectBase):
    id: EntityId | None = None


class ProjectUpdate(ProjectBase):
    name: Name | None = None

    @field_validator("name")
    @classmethod
    def reject_null_name(cls, value: str | None) -> str:
        if value is None:
            raise ValueError("name cannot be null")
        return value


class ProjectOut(CamelModel):
    id: str
    name: str
    bpm: int
    duration: float
    created_at: datetime
    updated_at: datetime
    track_ids: list[str]
