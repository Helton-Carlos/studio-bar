import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core.errors import (
    AppError,
    BadRequestError,
    ConflictError,
    ForbiddenError,
    NotFoundError,
    PayloadTooLargeError,
    UnauthorizedError,
    UnsupportedMediaTypeError,
    register_error_handlers,
)


def build_client(error: AppError) -> TestClient:
    app = FastAPI()
    register_error_handlers(app)

    @app.get("/boom")
    def boom() -> None:
        raise error

    return TestClient(app)


@pytest.mark.parametrize(
    ("error_class", "status_code"),
    [
        (BadRequestError, 400),
        (UnauthorizedError, 401),
        (ForbiddenError, 403),
        (NotFoundError, 404),
        (ConflictError, 409),
        (PayloadTooLargeError, 413),
        (UnsupportedMediaTypeError, 415),
    ],
)
def test_each_error_maps_to_its_status_code(error_class: type[AppError], status_code: int) -> None:
    response = build_client(error_class()).get("/boom")
    assert response.status_code == status_code
    assert response.json() == {"detail": error_class.detail}


def test_custom_detail_overrides_default() -> None:
    response = build_client(NotFoundError("Project not found")).get("/boom")
    assert response.json() == {"detail": "Project not found"}


def test_unauthorized_error_sends_bearer_challenge() -> None:
    response = build_client(UnauthorizedError()).get("/boom")
    assert response.headers["www-authenticate"] == "Bearer"


def test_other_errors_do_not_send_challenge() -> None:
    response = build_client(NotFoundError()).get("/boom")
    assert "www-authenticate" not in response.headers
