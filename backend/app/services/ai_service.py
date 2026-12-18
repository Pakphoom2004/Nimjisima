"""Placeholder service for future personal AI assistant workflows."""


class AiService:
    def get_status(self) -> dict[str, str]:
        return {
            "module": "ai",
            "status": "coming_soon",
            "message": "Personal AI assistant endpoints are scheduled for Phase 5.",
        }


ai_service = AiService()
