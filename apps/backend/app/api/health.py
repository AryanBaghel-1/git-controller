from fastapi import APIRouter
from app.ai.client import OllamaClient
from app.config import settings
from app.git.repo_service import RepositoryService
from app.models.schemas import HealthResponse
from app.telegram.bot import telegram_bot_service

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """
    Check health and operational status of RepoPilot backend services.
    """
    ollama_client = OllamaClient()
    repo_service = RepositoryService()

    ollama_ok = ollama_client.is_healthy()
    telegram_ok = telegram_bot_service.is_configured()
    repos_count = len(repo_service.load_repositories())

    return HealthResponse(
        status="ok",
        ollama=ollama_ok,
        telegram=telegram_ok,
        registered_repos_count=repos_count,
        scan_interval_hours=settings.SCAN_INTERVAL_HOURS,
    )
