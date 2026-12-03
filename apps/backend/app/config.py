from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    TELEGRAM_BOT_TOKEN: str = ""
    TELEGRAM_CHAT_ID: str = ""
    WEB_ORIGIN: str = "http://localhost:3000"

    OLLAMA_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "llama3.2:latest"

    SCAN_INTERVAL_HOURS: int = 1

    REPOS_FILE: Path = BASE_DIR / "repos.json"
    LOG_DIR: Path = BASE_DIR / "logs"
    PENDING_STATE_FILE: Path = BASE_DIR / "pending_approvals.json"
    SETTINGS_FILE: Path = BASE_DIR / "settings.json"

    model_config = SettingsConfigDict(
        env_file=[BASE_DIR / ".env", ".env"],
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
