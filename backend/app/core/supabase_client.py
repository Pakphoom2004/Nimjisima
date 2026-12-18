"""Lazy Supabase client factory for backend services."""

from typing import Any
from app.core.config import settings

_supabase_client: Any = None


def is_supabase_configured() -> bool:
    return bool(settings.supabase_url and settings.supabase_service_role_key)


def get_supabase_client() -> Any:
    """Return a singleton Supabase client when credentials are configured, else None."""
    global _supabase_client
    if not is_supabase_configured():
        return None

    if _supabase_client is None:
        from supabase import create_client

        _supabase_client = create_client(
            settings.supabase_url,
            settings.supabase_service_role_key,
        )
    return _supabase_client
