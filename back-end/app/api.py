from fastapi import APIRouter

from app.modules.audio.router import router as audio_router
from app.modules.auth.router import router as auth_router
from app.modules.health.router import router as health_router
from app.modules.projects.router import router as projects_router
from app.modules.tracks.router import router as tracks_router

api_router = APIRouter(prefix="/api")
api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(projects_router)
api_router.include_router(tracks_router)
api_router.include_router(audio_router)
