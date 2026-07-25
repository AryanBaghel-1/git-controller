from fastapi import APIRouter, HTTPException, status

from app.core.exceptions import TelegramServiceError
from app.models.schemas import MessageResponse, TelegramTestRequest
from app.telegram.bot import telegram_bot_service

router = APIRouter(tags=["Telegram"])


@router.post("/telegram/test", response_model=MessageResponse)
async def test_telegram_message(payload: TelegramTestRequest | None = None) -> MessageResponse:
    """
    Send a test notification message to the configured Telegram Chat ID.
    """
    if not telegram_bot_service.is_configured():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Telegram Bot Token or Chat ID is not configured in .env",
        )

    text = (payload.message if payload and payload.message else None) or (
        "🤖 <b>RepoPilot Test Notification</b>\n\n"
        "Your Telegram integration is configured correctly and ready to receive commit approval prompts!"
    )

    try:
        sent = await telegram_bot_service.send_text_message(text)
        if sent:
            return MessageResponse(message="Test message sent to Telegram successfully.")
        else:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to send Telegram test message.",
            )
    except TelegramServiceError as err:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=err.message,
        ) from err
