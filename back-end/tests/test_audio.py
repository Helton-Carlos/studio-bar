from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.modules.audio.sniffing import normalize_declared_type, sniff_content_type
from tests.conftest import WAV_BYTES, WEBM_BYTES


def put_audio(client: TestClient, auth: dict[str, str], track_id: str, data: bytes, content_type: str):
    return client.put(
        f"/api/tracks/{track_id}/audio",
        content=data,
        headers={**auth, "Content-Type": content_type},
    )


def audio_files(settings: Settings) -> list[Path]:
    return [p for p in settings.audio_dir.rglob("*") if p.is_file()]


def test_upload_and_download_roundtrip(
    client: TestClient, auth: dict[str, str], track_id: str, settings: Settings
) -> None:
    uploaded = put_audio(client, auth, track_id, WEBM_BYTES, "audio/webm;codecs=opus")
    assert uploaded.status_code == 200
    body = uploaded.json()
    assert body["hasAudio"] is True
    assert body["audioSize"] == len(WEBM_BYTES)
    assert body["audioContentType"] == "audio/webm"

    downloaded = client.get(f"/api/tracks/{track_id}/audio", headers=auth)
    assert downloaded.status_code == 200
    assert downloaded.content == WEBM_BYTES
    assert downloaded.headers["content-type"] == "audio/webm"
    assert downloaded.headers["x-content-type-options"] == "nosniff"
    assert len(audio_files(settings)) == 1


def test_upload_replaces_existing_audio(client: TestClient, auth: dict[str, str], track_id: str) -> None:
    put_audio(client, auth, track_id, WEBM_BYTES, "audio/webm")
    replaced = put_audio(client, auth, track_id, WAV_BYTES, "audio/wav")
    assert replaced.status_code == 200
    assert replaced.json()["audioContentType"] == "audio/wav"
    assert client.get(f"/api/tracks/{track_id}/audio", headers=auth).content == WAV_BYTES


def test_range_request_is_supported(client: TestClient, auth: dict[str, str], track_id: str) -> None:
    put_audio(client, auth, track_id, WEBM_BYTES, "audio/webm")
    response = client.get(f"/api/tracks/{track_id}/audio", headers={**auth, "Range": "bytes=0-3"})
    assert response.status_code == 206
    assert response.content == WEBM_BYTES[:4]


def test_upload_over_limit_is_rejected_and_leaves_nothing(
    client: TestClient, auth: dict[str, str], track_id: str, settings: Settings
) -> None:
    too_big = WEBM_BYTES + b"\x00" * settings.max_audio_bytes
    response = put_audio(client, auth, track_id, too_big, "audio/webm")
    assert response.status_code == 413
    assert audio_files(settings) == []
    assert client.get(f"/api/tracks/{track_id}", headers=auth).json()["hasAudio"] is False


def test_chunked_upload_without_content_length_is_capped(
    client: TestClient, auth: dict[str, str], track_id: str, settings: Settings
) -> None:
    def chunks():
        yield WEBM_BYTES
        for _ in range(settings.max_audio_bytes // 64 + 1):
            yield b"\x00" * 64

    response = client.put(
        f"/api/tracks/{track_id}/audio",
        content=chunks(),
        headers={**auth, "Content-Type": "audio/webm"},
    )
    assert response.status_code == 413
    assert audio_files(settings) == []


def test_failed_upload_keeps_previous_audio(client: TestClient, auth: dict[str, str], track_id: str) -> None:
    put_audio(client, auth, track_id, WEBM_BYTES, "audio/webm")
    bad = put_audio(client, auth, track_id, b"not audio at all", "audio/webm")
    assert bad.status_code == 415
    assert client.get(f"/api/tracks/{track_id}/audio", headers=auth).content == WEBM_BYTES


@pytest.mark.parametrize("content_type", ["text/html", "application/octet-stream", "image/png", "application/json", ""])
def test_disallowed_content_types(client: TestClient, auth: dict[str, str], track_id: str, content_type: str) -> None:
    assert put_audio(client, auth, track_id, WEBM_BYTES, content_type).status_code == 415


def test_content_must_match_declared_type(client: TestClient, auth: dict[str, str], track_id: str) -> None:
    assert put_audio(client, auth, track_id, b"<script>alert(1)</script>", "audio/webm").status_code == 415
    assert put_audio(client, auth, track_id, WAV_BYTES, "audio/webm").status_code == 415


def test_empty_body_is_rejected(client: TestClient, auth: dict[str, str], track_id: str) -> None:
    assert put_audio(client, auth, track_id, b"", "audio/webm").status_code == 400


def test_download_without_audio_is_404(client: TestClient, auth: dict[str, str], track_id: str) -> None:
    assert client.get(f"/api/tracks/{track_id}/audio", headers=auth).status_code == 404


def test_audio_is_isolated_between_users(
    client: TestClient, auth: dict[str, str], other_auth: dict[str, str], track_id: str
) -> None:
    put_audio(client, auth, track_id, WEBM_BYTES, "audio/webm")
    assert client.get(f"/api/tracks/{track_id}/audio", headers=other_auth).status_code == 404
    assert put_audio(client, other_auth, track_id, WEBM_BYTES, "audio/webm").status_code == 404
    assert client.delete(f"/api/tracks/{track_id}/audio", headers=other_auth).status_code == 404
    assert client.get(f"/api/tracks/{track_id}/audio", headers=auth).content == WEBM_BYTES


def test_audio_requires_authentication(client: TestClient, track_id: str) -> None:
    assert client.get(f"/api/tracks/{track_id}/audio").status_code == 401
    assert client.put(f"/api/tracks/{track_id}/audio", content=WEBM_BYTES).status_code == 401


def test_delete_audio_removes_file_and_flags(
    client: TestClient, auth: dict[str, str], track_id: str, settings: Settings
) -> None:
    put_audio(client, auth, track_id, WEBM_BYTES, "audio/webm")
    assert client.delete(f"/api/tracks/{track_id}/audio", headers=auth).status_code == 204
    assert audio_files(settings) == []
    track = client.get(f"/api/tracks/{track_id}", headers=auth).json()
    assert track["hasAudio"] is False
    assert track["audioSize"] is None


def test_deleting_track_removes_audio_file(
    client: TestClient, auth: dict[str, str], track_id: str, settings: Settings
) -> None:
    put_audio(client, auth, track_id, WEBM_BYTES, "audio/webm")
    client.delete(f"/api/tracks/{track_id}", headers=auth)
    assert audio_files(settings) == []


def test_deleting_project_removes_all_audio_files(
    client: TestClient, auth: dict[str, str], project_id: str, settings: Settings
) -> None:
    for track in ("one", "two"):
        client.post(f"/api/projects/{project_id}/tracks", json={"id": track}, headers=auth)
        put_audio(client, auth, track, WEBM_BYTES, "audio/webm")
    assert len(audio_files(settings)) == 2
    client.delete(f"/api/projects/{project_id}", headers=auth)
    assert audio_files(settings) == []


def test_stored_path_is_inside_user_directory(
    client: TestClient, auth: dict[str, str], track_id: str, settings: Settings
) -> None:
    put_audio(client, auth, track_id, WEBM_BYTES, "audio/webm")
    user_id = client.get("/api/auth/me", headers=auth).json()["id"]
    assert (settings.audio_dir / user_id / track_id).is_file()


@pytest.mark.parametrize(
    ("header", "expected"),
    [
        (b"\x1a\x45\xdf\xa3\x00", "audio/webm"),
        (b"OggS\x00\x02", "audio/ogg"),
        (b"\x00\x00\x00\x18ftypmp42", "audio/mp4"),
        (b"ID3\x04\x00", "audio/mpeg"),
        (b"\xff\xfb\x90\x00", "audio/mpeg"),
        (b"RIFF\x00\x00\x00\x00WAVEfmt ", "audio/wav"),
        (b"RIFF\x00\x00\x00\x00AVI LIST", None),
        (b"", None),
        (b"MZ\x90\x00", None),
    ],
)
def test_sniff_content_type(header: bytes, expected: str | None) -> None:
    assert sniff_content_type(header) == expected


@pytest.mark.parametrize(
    ("declared", "expected"),
    [
        ("audio/webm;codecs=opus", "audio/webm"),
        ("Audio/WAV", "audio/wav"),
        ("audio/x-wav", "audio/wav"),
        ("audio/mp3", "audio/mpeg"),
        ("video/webm", "audio/webm"),
        (None, None),
        ("", None),
    ],
)
def test_normalize_declared_type(declared: str | None, expected: str | None) -> None:
    assert normalize_declared_type(declared) == expected
