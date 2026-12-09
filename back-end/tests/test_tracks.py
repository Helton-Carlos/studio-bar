import pytest
from fastapi.testclient import TestClient

EFFECT = {"id": "reverb", "enabled": True, "amount": 40}
CLIP = {"id": "clip-1", "sourceStart": 0, "sourceEnd": 2.5, "start": 1}


def test_create_track_defaults_and_listing(client: TestClient, auth: dict[str, str], project_id: str) -> None:
    created = client.post(f"/api/projects/{project_id}/tracks", json={}, headers=auth)
    assert created.status_code == 201
    body = created.json()
    assert body["name"] == "New Track"
    assert body["projectId"] == project_id
    assert body["volume"] == 80 and body["pan"] == 0
    assert body["instrument"] is None
    assert body["effects"] == [] and body["clips"] == []
    assert body["hasAudio"] is False

    project = client.get(f"/api/projects/{project_id}", headers=auth).json()
    assert project["trackIds"] == [body["id"]]
    listed = client.get(f"/api/projects/{project_id}/tracks", headers=auth).json()
    assert [t["id"] for t in listed] == [body["id"]]


def test_track_roundtrips_effects_and_clips(client: TestClient, auth: dict[str, str], project_id: str) -> None:
    payload = {
        "id": "track-1",
        "name": "Vocal",
        "color": "#ef4444",
        "instrument": "voice",
        "effects": [EFFECT],
        "clips": [CLIP],
        "volume": 55,
        "pan": -30,
        "mute": True,
        "solo": True,
        "order": 2,
    }
    created = client.post(f"/api/projects/{project_id}/tracks", json=payload, headers=auth)
    assert created.status_code == 201
    fetched = client.get("/api/tracks/track-1", headers=auth).json()
    for key, value in payload.items():
        assert fetched[key] == value


def test_update_track_is_partial_and_can_clear_instrument(
    client: TestClient, auth: dict[str, str], project_id: str
) -> None:
    client.post(
        f"/api/projects/{project_id}/tracks",
        json={"id": "t1", "instrument": "drums", "effects": [EFFECT], "volume": 70},
        headers=auth,
    )
    changed = client.put("/api/tracks/t1", json={"volume": 20}, headers=auth).json()
    assert changed["volume"] == 20
    assert changed["instrument"] == "drums"
    assert changed["effects"] == [EFFECT]
    cleared = client.put("/api/tracks/t1", json={"instrument": None}, headers=auth).json()
    assert cleared["instrument"] is None
    assert cleared["volume"] == 20


def test_update_track_cannot_change_id_or_project(
    client: TestClient, auth: dict[str, str], project_id: str, track_id: str
) -> None:
    response = client.put(
        f"/api/tracks/{track_id}",
        json={"id": "hacked", "projectId": "other", "name": "Renamed"},
        headers=auth,
    )
    body = response.json()
    assert body["id"] == track_id
    assert body["projectId"] == project_id
    assert body["name"] == "Renamed"


@pytest.mark.parametrize(
    "payload",
    [
        {"volume": 101},
        {"volume": -1},
        {"pan": 101},
        {"pan": -101},
        {"color": "red"},
        {"color": "#12345"},
        {"instrument": "banjo"},
        {"name": ""},
        {"order": -1},
        {"effects": [{"id": "fuzz", "enabled": True, "amount": 10}]},
        {"effects": [{"id": "reverb", "enabled": True, "amount": 101}]},
        {"clips": [{"id": "c", "sourceStart": 2, "sourceEnd": 1, "start": 0}]},
        {"clips": [{"id": "c", "sourceStart": 1, "sourceEnd": 1, "start": 0}]},
        {"clips": [{"id": "c", "sourceStart": -1, "sourceEnd": 1, "start": 0}]},
        {"clips": [{"id": "c", "sourceStart": 0, "sourceEnd": 1, "start": -1}]},
        {"clips": [{"id": "../c", "sourceStart": 0, "sourceEnd": 1, "start": 0}]},
        {"effects": [EFFECT] * 17},
    ],
)
def test_track_validation(client: TestClient, auth: dict[str, str], project_id: str, payload: dict) -> None:
    assert client.post(f"/api/projects/{project_id}/tracks", json=payload, headers=auth).status_code == 422


def test_track_limit_per_project(client: TestClient, auth: dict[str, str], project_id: str) -> None:
    for _ in range(3):
        assert client.post(f"/api/projects/{project_id}/tracks", json={}, headers=auth).status_code == 201
    response = client.post(f"/api/projects/{project_id}/tracks", json={}, headers=auth)
    assert response.status_code == 409


def test_tracks_are_ordered_by_order_field(client: TestClient, auth: dict[str, str], project_id: str) -> None:
    for track_id, order in (("a", 2), ("b", 0), ("c", 1)):
        client.post(f"/api/projects/{project_id}/tracks", json={"id": track_id, "order": order}, headers=auth)
    listed = client.get(f"/api/projects/{project_id}/tracks", headers=auth).json()
    assert [t["id"] for t in listed] == ["b", "c", "a"]


def test_other_user_cannot_touch_tracks(
    client: TestClient, auth: dict[str, str], other_auth: dict[str, str], project_id: str, track_id: str
) -> None:
    assert client.get(f"/api/projects/{project_id}/tracks", headers=other_auth).status_code == 404
    assert client.post(f"/api/projects/{project_id}/tracks", json={}, headers=other_auth).status_code == 404
    assert client.get(f"/api/tracks/{track_id}", headers=other_auth).status_code == 404
    assert client.put(f"/api/tracks/{track_id}", json={"name": "x"}, headers=other_auth).status_code == 404
    assert client.delete(f"/api/tracks/{track_id}", headers=other_auth).status_code == 404
    assert client.get(f"/api/tracks/{track_id}", headers=auth).json()["name"] == "Guitar"


def test_track_id_collision_returns_409(client: TestClient, auth: dict[str, str], project_id: str) -> None:
    client.post(f"/api/projects/{project_id}/tracks", json={"id": "dup"}, headers=auth)
    assert client.post(f"/api/projects/{project_id}/tracks", json={"id": "dup"}, headers=auth).status_code == 409


def test_delete_track(client: TestClient, auth: dict[str, str], project_id: str, track_id: str) -> None:
    assert client.delete(f"/api/tracks/{track_id}", headers=auth).status_code == 204
    assert client.get(f"/api/tracks/{track_id}", headers=auth).status_code == 404
    assert client.get(f"/api/projects/{project_id}", headers=auth).json()["trackIds"] == []
