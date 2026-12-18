"""Authentication helpers prepared for Supabase JWT verification."""

from fastapi import Header


async def get_optional_bearer_token(authorization: str | None = Header(default=None)) -> str | None:
    """Extract a Bearer token from the Authorization header when present."""
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    return authorization.split(" ", 1)[1].strip()
