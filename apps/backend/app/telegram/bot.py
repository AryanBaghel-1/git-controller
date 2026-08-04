import html
import logging
from typing import TYPE_CHECKING
from telegram import InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import Application, CallbackQueryHandler

from app.config import settings
from app.core.exceptions import TelegramServiceError
from app.models.schemas import SemanticCommitGroup

if TYPE_CHECKING:
    from app.telegram.handlers import TelegramActionHandlers

logger = logging.getLogger("repopilot.telegram.bot")


class TelegramBotService:
    """
    Service for sending rich Telegram commit approval messages and handling bot lifecycle.
    """

    def __init__(
        self,
        token: str | None = None,
        chat_id: str | None = None,
    ):
        self.token = token or settings.TELEGRAM_BOT_TOKEN
        self.chat_id = chat_id or settings.TELEGRAM_CHAT_ID
        self.app: Application | None = None
        self._is_running = False

    def is_configured(self) -> bool:
        """Check if Telegram Bot Token and Chat ID are configured."""
        return bool(self.token and self.chat_id)

    async def start(self, handlers: "TelegramActionHandlers | None" = None) -> None:
        """Initialize and start the Telegram bot application for inline button callbacks."""
        if not self.is_configured():
            logger.warning("Telegram Bot Token or Chat ID not configured. Bot polling disabled.")
            return

        if self._is_running:
            return

        try:
            builder = Application.builder().token(self.token)
            self.app = builder.build()

            if handlers:
                # Register callback query handler for inline keyboard buttons
                self.app.add_handler(CallbackQueryHandler(handlers.handle_callback_query))

            await self.app.initialize()
            await self.app.start()
            if self.app.updater:
                await self.app.updater.start_polling()

            self._is_running = True
            logger.info("Telegram Bot service started successfully.")

        except Exception as err:
            logger.error(f"Failed to start Telegram Bot service: {err}")

    async def stop(self) -> None:
        """Stop and shutdown the Telegram bot instance."""
        if self.app and self._is_running:
            try:
                if self.app.updater:
                    await self.app.updater.stop()
                await self.app.stop()
                await self.app.shutdown()
                self._is_running = False
                logger.info("Telegram Bot service stopped.")
            except Exception as err:
                logger.error(f"Error stopping Telegram Bot: {err}")

    async def send_text_message(self, text: str) -> bool:
        """Send a plain text or HTML message to the configured Telegram Chat ID."""
        if not self.is_configured():
            logger.warning("Cannot send Telegram message: Bot Token or Chat ID missing.")
            return False

        if not self.app or not self.app.bot:
            # Fallback to direct bot instance if app polling isn't initialized
            from telegram import Bot
            bot = Bot(token=self.token)
            await bot.send_message(chat_id=self.chat_id, text=text, parse_mode="HTML")
            return True

        await self.app.bot.send_message(
            chat_id=self.chat_id,
            text=text,
            parse_mode="HTML",
        )
        return True

    async def send_approval_request(
        self,
        repo_id: str,
        repo_name: str,
        branch: str,
        group: SemanticCommitGroup,
    ) -> bool:
        """
        Format and send a rich commit approval request message to Telegram with 5 inline buttons.
        """
        if not self.is_configured():
            logger.warning("Cannot send approval request: Telegram not configured.")
            return False

        # Format files list
        file_lines = []
        for f in group.files[:6]:
            file_lines.append(f"  • <code>{html.escape(f.status)}</code>: {html.escape(f.path)}")
        if len(group.files) > 6:
            file_lines.append(f"  • <i>... and {len(group.files) - 6} more file(s)</i>")

        file_list_str = "\n".join(file_lines)

        # Message template
        message_text = (
            f"🚀 <b>RepoPilot Commit Approval Required</b>\n\n"
            f"📁 <b>Repository:</b> <code>{html.escape(repo_name)}</code>\n"
            f"🌿 <b>Branch:</b> <code>{html.escape(branch)}</code>\n"
            f"📊 <b>Commit Group:</b> {group.group_index} of {group.total_groups} (<i>{html.escape(group.group_name)}</i>)\n"
            f"📑 <b>Files Changed ({len(group.files)}):</b>\n{file_list_str}\n\n"
            f"💡 <b>Suggested Commit Message:</b>\n"
            f"<code>{html.escape(group.suggested_commit_message)}</code>\n\n"
            f"📝 <b>AI Summary:</b>\n{html.escape(group.summary)}\n"
        )

        # Build 5 Inline Keyboard Buttons
        # Row 1: Approve | Reject
        # Row 2: Skip Repo
        # Row 3: Approve All | Reject All
        keyboard = [
            [
                InlineKeyboardButton("✅ Approve", callback_data=f"approve:{group.group_id}"),
                InlineKeyboardButton("❌ Reject", callback_data=f"reject:{group.group_id}"),
            ],
            [
                InlineKeyboardButton("⏭️ Skip Repository", callback_data=f"skip_repo:{repo_id}"),
            ],
            [
                InlineKeyboardButton("🚀 Approve All Groups", callback_data=f"approve_all:{repo_id}"),
                InlineKeyboardButton("🚫 Reject All", callback_data=f"reject_all:{repo_id}"),
            ],
        ]

        reply_markup = InlineKeyboardMarkup(keyboard)

        try:
            if not self.app or not self.app.bot:
                from telegram import Bot
                bot = Bot(token=self.token)
                await bot.send_message(
                    chat_id=self.chat_id,
                    text=message_text,
                    parse_mode="HTML",
                    reply_markup=reply_markup,
                )
            else:
                await self.app.bot.send_message(
                    chat_id=self.chat_id,
                    text=message_text,
                    parse_mode="HTML",
                    reply_markup=reply_markup,
                )

            logger.info(
                f"Dispatched Telegram approval prompt for '{repo_name}' group '{group.group_id}'"
            )
            return True

        except Exception as err:
            logger.error(f"Failed to send Telegram approval request: {err}")
            raise TelegramServiceError(f"Failed to send approval request: {err}") from err


# Global singleton bot service instance
telegram_bot_service = TelegramBotService()
