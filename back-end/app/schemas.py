from typing import Annotated, Literal, Self

from pydantic import Field, StringConstraints, model_validator

from app.core.schemas import CamelModel, EntityId, Name

InstrumentId = Literal["electric-guitar", "acoustic-guitar", "keyboard", "drums", "voice"]
EffectId = Literal["lowcut", "compressor", "deesser", "equalizer", "distortion", "chorus", "delay", "reverb"]

HexColor = Annotated[str, StringConstraints(pattern=r"^#[0-9a-fA-F]{6}$")]
Percent = Annotated[int, Field(ge=0, le=100)]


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
