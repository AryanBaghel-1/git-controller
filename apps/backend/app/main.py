from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.commits import router as commit_router
from app.api.health import router as health_router
from app.api.repos import router as repo_router
from app.api.telegram import router as telegram_router
from app.config import settings
from app.core.logging import setup_logging
from app.scheduler.scheduler import RepositoryScheduler
from app.telegram.bot import telegram_bot_service
from app.telegram.handlers import TelegramActionHandlers

# Initialize application logging
logger = setup_logging()

# Background scheduler instance
scheduler = RepositoryScheduler()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager controlling background worker startups and shutdowns.
    """
    logger.info("Starting RepoPilot Backend Service...")

    # Start Telegram Bot inline keyboard action handler
    handlers = TelegramActionHandlers()
    await telegram_bot_service.start(handlers=handlers)

    # Start background repository scan scheduler
    scheduler.start()

    yield

    logger.info("Shutting down RepoPilot Backend Service...")
    scheduler.stop()
    await telegram_bot_service.stop()
    logger.info("RepoPilot Backend shutdown complete.")


app = FastAPI(
    title="RepoPilot AI Git Automation Backend",
    description=(
        "Production-ready backend for RepoPilot: AI-powered local Git automation assistant "
        "using Ollama (qwen3:8b) and Telegram interactive approvals."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# Configure CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.WEB_ORIGIN,
        "http://127.0.0.1:3000",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers under /api
app.include_router(health_router, prefix="/api")
app.include_router(repo_router, prefix="/api")
app.include_router(commit_router, prefix="/api")
app.include_router(telegram_router, prefix="/api")
from app.api.settings import router as settings_router
app.include_router(settings_router, prefix="/api")
