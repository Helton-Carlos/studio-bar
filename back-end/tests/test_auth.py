import jwt
import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.core.config import Settings
from app.main import create_app
from tests.conftest import PASSWORD, register_and_login


def test_register_returns_user_without_password(client: TestClient) -> None:
    response = client.post("/api/auth/register", json={"email": "Alice@Example.com", "password": PASSWORD})
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "alice@example.com"
    assert "createdAt" in body
    assert "password" not in body and "passwordHash" not in body


def test_register_rejects_duplicate_email_case_insensitive(client: TestClient) -> None:
    client.post("/api/auth/register", json={"email": "alice@example.com", "password": PASSWORD})
    response = client.post("/api/auth/register", json={"email": "ALICE@example.com", "password": PASSWORD})
    assert response.status_code == 409


@pytest.mark.parametrize(
    "payload",
    [
        {"email": "not-an-email", "password": PASSWORD},
        {"email": "a@example.com", "password": "short"},
        {"email": "a@example.com", "password": "x" * 129},
    ],
)
def test_register_validates_input(client: TestClient, payload: dict[str, str]) -> None:
    assert client.post("/api/auth/register", json=payload).status_code == 422


def test_registration_can_be_disabled(settings: Settings) -> None:
    settings.allow_registration = False
    with TestClient(create_app(settings)) as client:
        response = client.post("/api/auth/register", json={"email": "a@example.com", "password": PASSWORD})
    assert response.status_code == 403


def test_login_wrong_password_and_unknown_user_look_the_same(client: TestClient) -> None:
    client.post("/api/auth/register", json={"email": "alice@example.com", "password": PASSWORD})
    wrong = client.post("/api/auth/login", data={"username": "alice@example.com", "password": "wrong-password"})
    unknown = client.post("/api/auth/login", data={"username": "nobody@example.com", "password": PASSWORD})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_login_is_case_insensitive_on_email(client: TestClient) -> None:
    client.post("/api/auth/register", json={"email": "alice@example.com", "password": PASSWORD})
    response = client.post("/api/auth/login", data={"username": "ALICE@example.com", "password": PASSWORD})
    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"


def test_me_returns_current_user(client: TestClient, auth: dict[str, str]) -> None:
    response = client.get("/api/auth/me", headers=auth)
    assert response.status_code == 200
    assert response.json()["email"] == "alice@example.com"


@pytest.mark.parametrize("path", ["/api/auth/me", "/api/projects", "/api/tracks/x"])
def test_protected_routes_require_token(client: TestClient, path: str) -> None:
    response = client.get(path)
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"


def test_garbage_token_is_rejected(client: TestClient) -> None:
    response = client.get("/api/auth/me", headers={"Authorization": "Bearer not.a.token"})
    assert response.status_code == 401


def test_token_signed_with_other_key_is_rejected(client: TestClient) -> None:
    forged = jwt.encode({"sub": "someone", "exp": 9999999999}, "another-key-another-key-another-key!", algorithm="HS256")
    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {forged}"})
    assert response.status_code == 401


def test_expired_token_is_rejected(client: TestClient, settings: Settings) -> None:
    register_and_login(client, "alice@example.com")
    user_id = client.get(
        "/api/auth/me",
        headers=register_and_login(client, "bob@example.com"),
    ).json()["id"]
    expired = jwt.encode({"sub": user_id, "exp": 1}, settings.secret_key, algorithm="HS256")
    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {expired}"})
    assert response.status_code == 401


def test_unsigned_none_algorithm_token_is_rejected(client: TestClient) -> None:
    forged = jwt.encode({"sub": "x", "exp": 9999999999}, key=None, algorithm="none")
    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {forged}"})
    assert response.status_code == 401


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


def test_health_is_public(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
    assert response.headers["x-content-type-options"] == "nosniff"
