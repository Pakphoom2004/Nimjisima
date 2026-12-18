"""AI API v1 stub for future personal AI assistant endpoints."""

from fastapi import APIRouter
from app.services.ai_service import ai_service

router = APIRouter(prefix="/ai", tags=["AI"])


@router.get("/status")
async def get_ai_status() -> dict[str, str]:
    return ai_service.get_status()
