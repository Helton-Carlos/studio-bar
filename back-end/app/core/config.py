import logging
import secrets
from pathlib import Path
from typing import Self

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger("studio")

MIN_SECRET_LENGTH = 32


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: str = "development"
    secret_key: str = ""
    access_token_minutes: int = 60 * 24
    database_url: str = "sqlite:///./data/studio.db"
    audio_dir: Path = Path("data/audio")
    max_audio_bytes: int = 100 * 1024 * 1024
    max_tracks_per_project: int = 8
    allow_registration: bool = True
    cors_origins: str = "http://localhost:3000,http://localhost:4173"

    @property
    def is_production(self) -> bool:
        return self.environment.lower() == "production"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @model_validator(mode="after")
    def ensure_secret_key(self) -> Self:
        if not self.secret_key:
            if self.is_production:
                raise ValueError("SECRET_KEY is required in production")
            self.secret_key = secrets.token_urlsafe(48)
            logger.warning("SECRET_KEY not set, using an ephemeral key. Tokens stop working on restart.")
        elif self.is_production and len(self.secret_key) < MIN_SECRET_LENGTH:
            raise ValueError(f"SECRET_KEY must have at least {MIN_SECRET_LENGTH} characters in production")
        return self
