"""Health check endpoint."""

from datetime import datetime, timezone
from fastapi import APIRouter
from app.core.config import settings
from app.core.supabase_client import is_supabase_configured
from app.schemas.health import HealthResponse

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Verify that the Nimjisima FastAPI backend is running and reachable."""
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        environment=settings.app_env,
        supabase_configured=is_supabase_configured(),
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
