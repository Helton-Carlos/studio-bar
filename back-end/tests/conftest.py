from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app

PASSWORD = "correct-horse-battery"

WEBM_BYTES = b"\x1a\x45\xdf\xa3" + b"\x00" * 64
WAV_BYTES = b"RIFF\x24\x00\x00\x00WAVEfmt " + b"\x00" * 32


@pytest.fixture
def settings(tmp_path: Path) -> Settings:
    return Settings(
        environment="test",
        secret_key="test-secret-key-with-more-than-thirty-two-chars",
        database_url="sqlite://",
        audio_dir=tmp_path / "audio",
        max_audio_bytes=1024,
        max_tracks_per_project=3,
    )


@pytest.fixture
def client(settings: Settings) -> Iterator[TestClient]:
    with TestClient(create_app(settings)) as test_client:
        yield test_client


def register_and_login(client: TestClient, email: str) -> dict[str, str]:
    created = client.post("/api/auth/register", json={"email": email, "password": PASSWORD})
    assert created.status_code == 201
    login = client.post("/api/auth/login", data={"username": email, "password": PASSWORD})
    assert login.status_code == 200
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


@pytest.fixture
def auth(client: TestClient) -> dict[str, str]:
    return register_and_login(client, "alice@example.com")


@pytest.fixture
def other_auth(client: TestClient) -> dict[str, str]:
    return register_and_login(client, "bob@example.com")


@pytest.fixture
def project_id(client: TestClient, auth: dict[str, str]) -> str:
    response = client.post("/api/projects", json={"name": "Demo", "bpm": 100}, headers=auth)
    assert response.status_code == 201
    return response.json()["id"]


@pytest.fixture
def track_id(client: TestClient, auth: dict[str, str], project_id: str) -> str:
    response = client.post(f"/api/projects/{project_id}/tracks", json={"name": "Guitar"}, headers=auth)
    assert response.status_code == 201
    return response.json()["id"]
