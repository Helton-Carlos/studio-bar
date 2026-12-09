from datetime import datetime
from typing import Annotated, Literal, Self

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints, field_validator, model_validator
from pydantic.alias_generators import to_camel

InstrumentId = Literal["electric-guitar", "acoustic-guitar", "keyboard", "drums", "voice"]
EffectId = Literal["lowcut", "compressor", "deesser", "equalizer", "distortion", "chorus", "delay", "reverb"]

EntityId = Annotated[str, StringConstraints(pattern=r"^[A-Za-z0-9_-]{1,64}$")]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
HexColor = Annotated[str, StringConstraints(pattern=r"^#[0-9a-fA-F]{6}$")]
Percent = Annotated[int, Field(ge=0, le=100)]


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def lowercase_email(cls, value: str) -> str:
        return value.lower()


class UserOut(CamelModel):
    id: str
    email: str
    created_at: datetime


class TokenOut(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"


class TrackEffect(CamelModel):
    id: EffectId
    enabled: bool
    amount: Percent


class TrackClip(CamelModel):
    id: EntityId
    source_start: float = Field(ge=0)
    source_end: float = Field(gt=0)
    start: float = Field(ge=0)

    @model_validator(mode="after")
    def check_range(self) -> Self:
        if self.source_end <= self.source_start:
            raise ValueError("sourceEnd must be greater than sourceStart")
        return self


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


class TrackBase(CamelModel):
    name: Name = "New Track"
    color: HexColor = "#3b82f6"
    instrument: InstrumentId | None = None
    effects: list[TrackEffect] = Field(default_factory=list, max_length=16)
    clips: list[TrackClip] = Field(default_factory=list, max_length=2000)
    volume: Percent = 80
    pan: int = Field(default=0, ge=-100, le=100)
    mute: bool = False
    solo: bool = False
    order: int = Field(default=0, ge=0, le=1000)


class TrackCreate(TrackBase):
    id: EntityId | None = None


class TrackUpdate(TrackBase):
    pass


class TrackOut(CamelModel):
    id: str
    project_id: str
    name: str
    color: str
    instrument: InstrumentId | None
    effects: list[TrackEffect]
    clips: list[TrackClip]
    volume: int
    pan: int
    mute: bool
    solo: bool
    order: int
    has_audio: bool
    audio_size: int | None
    audio_content_type: str | None
