import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_production_requires_strong_secret() -> None:
    with pytest.raises(ValidationError):
        Settings(environment="production", secret_key="")
    with pytest.raises(ValidationError):
        Settings(environment="production", secret_key="short")
    assert Settings(environment="production", secret_key="x" * 40).is_production


def test_development_generates_ephemeral_secret() -> None:
    first = Settings(environment="development", secret_key="")
    second = Settings(environment="development", secret_key="")
    assert len(first.secret_key) >= 32
    assert first.secret_key != second.secret_key
