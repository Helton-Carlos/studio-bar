from fastapi import FastAPI

from app.api import api_router
from app.core.config import Settings
from app.core.database import build_engine, build_session_factory
from app.core.errors import register_error_handlers
from app.core.middleware import register_middleware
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
    app.state.settings = settings
    app.state.engine = engine
    app.state.session_factory = build_session_factory(engine)
    app.state.storage = AudioStorage(settings.audio_dir)

    register_error_handlers(app)
    register_middleware(app, settings)
    app.include_router(api_router)
    return app
