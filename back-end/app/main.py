from collections.abc import Awaitable, Callable

from fastapi import APIRouter, FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import Settings
from app.core.errors import register_error_handlers
from app.core.database import build_engine, build_session_factory
from app.modules.auth.router import router as auth_router
from app.modules.projects.router import router as projects_router
from app.modules.tracks.router import router as tracks_router
from app.modules.audio.router import router as audio_router
from app.routes import health
from app.core.storage import AudioStorage
from app.models import Base


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    engine = build_engine(settings.database_url)
    Base.metadata.create_all(engine)

    app = FastAPI(
        title="Studio Bar API",
        version="0.1.0",
        docs_url=None if settings.is_production else "/docs",
        redoc_url=None,
        openapi_url=None if settings.is_production else "/openapi.json",
    )
    register_error_handlers(app)
    app.state.settings = settings
    app.state.engine = engine
    app.state.session_factory = build_session_factory(engine)
    app.state.storage = AudioStorage(settings.audio_dir)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.middleware("http")
    async def security_headers(request: Request, call_next: Callable[[Request], Awaitable[Response]]) -> Response:
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        return response

    api = APIRouter(prefix="/api")
    api.include_router(health.router)
    api.include_router(auth_router)
    api.include_router(projects_router)
    api.include_router(tracks_router)
    api.include_router(audio_router)
    app.include_router(api)
    return app
