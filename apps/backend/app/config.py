from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    TELEGRAM_BOT_TOKEN: str
    TELEGRAM_CHAT_ID: str

    OLLAMA_URL: str
    OLLAMA_MODEL: str

    SCAN_INTERVAL_HOURS: int

    REPOS_FILE: Path = Path("repos.json")
    REPOS_LOGS: Path = Path("logs")

    model_config = SettingsConfigDict(env_file=".env")


settings = Settings()
