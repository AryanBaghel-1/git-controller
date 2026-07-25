import json
import tempfile
from pathlib import Path

from fastapi import APIRouter, status
from pydantic import BaseModel

from app.config import settings

router = APIRouter(
    prefix="/settings",
    tags=["Settings"],
)

SETTINGS_FILE = settings.SETTINGS_FILE


class AppSettings(BaseModel):
    scanDirectory: str = ""
    autoCommit: bool = False
    notifications: bool = True
    commitPrefix: str = ""
    syncIntervalMinutes: int = 5
    aiSuggestions: bool = True
    darkMode: bool = True


def load_settings() -> AppSettings:
    if not SETTINGS_FILE.exists():
        return AppSettings()

    try:
        with SETTINGS_FILE.open("r", encoding="utf-8") as file:
            return AppSettings.model_validate(json.load(file))

    except (json.JSONDecodeError, ValueError, TypeError):
        return AppSettings()


def save_settings(settings: AppSettings) -> None:
    with tempfile.NamedTemporaryFile(
        "w",
        encoding="utf-8",
        dir=SETTINGS_FILE.parent,
        delete=False,
    ) as file:
        json.dump(settings.model_dump(), file, indent=4)
        file.write("\n")
        temp_file = Path(file.name)

    temp_file.replace(SETTINGS_FILE)


@router.get(
    "/",
    status_code=status.HTTP_200_OK,
)
def get_settings():
    """
    Return persisted web app settings.
    """

    return load_settings()


@router.put(
    "/",
    status_code=status.HTTP_200_OK,
)
def update_settings(settings: AppSettings):
    """
    Persist web app settings.
    """

    save_settings(settings)

    return settings
