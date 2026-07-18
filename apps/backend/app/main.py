from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.health import router as health_router
from app.api.repos import router as repo_router
from app.api.telegram import router as telegram_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Backend Started")
    yield
    print("Backend Stopped")


app = FastAPI(
    title="Git Automation Backend",
    description="AI-powered Git Automation Backend",
    lifespan=lifespan
)

# Register API routes
app.include_router(health_router)
app.include_router(repo_router)
app.include_router(telegram_router)