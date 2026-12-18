"""Aggregates all v1 feature routers."""

from fastapi import APIRouter
from app.api.v1 import ai, finance, health, stocks

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(finance.router)
api_router.include_router(stocks.router)
api_router.include_router(ai.router)
