import pytest
from fastapi.testclient import TestClient


def test_create_project_uses_camel_case_and_defaults(client: TestClient, auth: dict[str, str]) -> None:
    response = client.post("/api/projects", json={"name": "  My song  "}, headers=auth)
    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "My song"
    assert body["bpm"] == 120
    assert body["duration"] == 0
    assert body["trackIds"] == []
    assert {"id", "createdAt", "updatedAt"} <= body.keys()


def test_create_project_accepts_client_id(client: TestClient, auth: dict[str, str]) -> None:
    response = client.post("/api/projects", json={"id": "project-123-abc", "name": "X"}, headers=auth)
    assert response.status_code == 201
    assert response.json()["id"] == "project-123-abc"


def test_client_id_cannot_collide_across_users(
    client: TestClient, auth: dict[str, str], other_auth: dict[str, str]
) -> None:
    client.post("/api/projects", json={"id": "shared", "name": "A"}, headers=auth)
    response = client.post("/api/projects", json={"id": "shared", "name": "B"}, headers=other_auth)
    assert response.status_code == 409
    assert client.get("/api/projects/shared", headers=other_auth).status_code == 404


@pytest.mark.parametrize("bad_id", ["../etc", "a/b", "a b", "", "x" * 65, "..\\x"])
def test_create_project_rejects_unsafe_ids(client: TestClient, auth: dict[str, str], bad_id: str) -> None:
    response = client.post("/api/projects", json={"id": bad_id, "name": "X"}, headers=auth)
    assert response.status_code == 422


@pytest.mark.parametrize(
    "payload",
    [
        {"name": ""},
        {"name": "   "},
        {"name": "x" * 121},
        {"name": "ok", "bpm": 59},
        {"name": "ok", "bpm": 241},
        {"name": "ok", "duration": -1},
        {"bpm": 100},
    ],
)
def test_create_project_validates_input(client: TestClient, auth: dict[str, str], payload: dict) -> None:
    assert client.post("/api/projects", json=payload, headers=auth).status_code == 422


def test_list_returns_only_own_projects(
    client: TestClient, auth: dict[str, str], other_auth: dict[str, str]
) -> None:
    client.post("/api/projects", json={"name": "Mine"}, headers=auth)
    client.post("/api/projects", json={"name": "Theirs"}, headers=other_auth)
    names = [p["name"] for p in client.get("/api/projects", headers=auth).json()]
    assert names == ["Mine"]


def test_update_project_is_partial(client: TestClient, auth: dict[str, str], project_id: str) -> None:
    before = client.get(f"/api/projects/{project_id}", headers=auth).json()
    response = client.put(f"/api/projects/{project_id}", json={"bpm": 90, "duration": 12.5}, headers=auth)
    assert response.status_code == 200
    body = response.json()
    assert body["bpm"] == 90
    assert body["duration"] == 12.5
    assert body["name"] == "Demo"
    assert body["updatedAt"] >= before["updatedAt"]


def test_update_project_ignores_id_and_rejects_null_name(
    client: TestClient, auth: dict[str, str], project_id: str
) -> None:
    renamed = client.put(f"/api/projects/{project_id}", json={"id": "hacked", "name": "New"}, headers=auth)
    assert renamed.json()["id"] == project_id
    assert client.put(f"/api/projects/{project_id}", json={"name": None}, headers=auth).status_code == 422


def test_other_user_cannot_read_update_or_delete(
    client: TestClient, auth: dict[str, str], other_auth: dict[str, str], project_id: str
) -> None:
    url = f"/api/projects/{project_id}"
    assert client.get(url, headers=other_auth).status_code == 404
    assert client.put(url, json={"name": "Stolen"}, headers=other_auth).status_code == 404
    assert client.delete(url, headers=other_auth).status_code == 404
    assert client.get(url, headers=auth).json()["name"] == "Demo"


def test_delete_project_removes_tracks(client: TestClient, auth: dict[str, str], project_id: str, track_id: str) -> None:
    assert client.delete(f"/api/projects/{project_id}", headers=auth).status_code == 204
    assert client.get(f"/api/projects/{project_id}", headers=auth).status_code == 404
    assert client.get(f"/api/tracks/{track_id}", headers=auth).status_code == 404


def test_unknown_project_is_404(client: TestClient, auth: dict[str, str]) -> None:
    assert client.get("/api/projects/missing", headers=auth).status_code == 404
