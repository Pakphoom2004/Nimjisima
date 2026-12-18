"""Stocks API v1 stub for future portfolio & analysis endpoints."""

from fastapi import APIRouter
from app.services.stocks_service import stocks_service

router = APIRouter(prefix="/stocks", tags=["Stocks"])


@router.get("/status")
async def get_stocks_status() -> dict[str, str]:
    return stocks_service.get_status()
