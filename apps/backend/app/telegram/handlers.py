import html
import logging
from telegram import Update
from telegram.ext import ContextTypes

from app.core.exceptions import GitRepositoryError
from app.git.git_manager import GitManager
from app.state.pending_manager import pending_manager

logger = logging.getLogger("repopilot.telegram.handlers")


class TelegramActionHandlers:
    """
    Action callback handlers for Telegram inline keyboard buttons.
    """

    async def handle_callback_query(
        self,
        update: Update,
        context: ContextTypes.DEFAULT_TYPE,
    ) -> None:
        """Central CallbackQuery router for all inline buttons."""
        query = update.callback_query
        if not query or not query.data:
            return

        await query.answer()
        data = query.data

        if ":" not in data:
            logger.warning(f"Invalid callback data received: '{data}'")
            return

        action, target_id = data.split(":", 1)
        logger.info(f"Processing Telegram inline action '{action}' for target '{target_id}'")

        try:
            if action == "approve":
                await self._handle_approve_single(query, target_id)
            elif action == "reject":
                await self._handle_reject_single(query, target_id)
            elif action == "skip_repo":
                await self._handle_skip_repo(query, target_id)
            elif action == "approve_all":
                await self._handle_approve_all(query, target_id)
            elif action == "reject_all":
                await self._handle_reject_all(query, target_id)
            else:
                logger.warning(f"Unknown action command: '{action}'")
        except Exception as err:
            logger.error(f"Error executing Telegram callback action '{action}': {err}")
            await query.edit_message_text(
                f"❌ <b>Execution Error:</b> {html.escape(str(err))}",
                parse_mode="HTML",
            )

    async def _handle_approve_single(self, query, group_id: str) -> None:
        """Approve, stage, commit, and push a single commit group."""
        pending = pending_manager.get_approval(group_id)
        if not pending:
            await query.edit_message_text("⚠️ <i>This approval request is no longer active.</i>", parse_mode="HTML")
            return

        group = pending.commit_group
        git_mgr = GitManager(pending.repo_path)
        file_paths = [f.path for f in group.files]

        # 1. Stage specific files
        git_mgr.stage_files(file_paths)

        # 2. Commit with AI message
        commit_hash = git_mgr.commit_staged(group.suggested_commit_message)

        # 3. Push to remote
        push_notice = ""
        try:
            git_mgr.push_current_branch()
            push_notice = " and pushed to origin"
        except GitRepositoryError as push_err:
            logger.warning(f"Commit succeeded but push failed: {push_err}")
            push_notice = f" (commit created, push failed: {push_err.message})"

        # Mark state approved
        pending_manager.mark_approval_status(group_id, "approved")

        # Edit Telegram message
        await query.edit_message_text(
            f"✅ <b>Approved & Committed!</b>\n\n"
            f"📁 <b>Repo:</b> <code>{html.escape(pending.repo_name)}</code>\n"
            f"💡 <b>Message:</b> <code>{html.escape(group.suggested_commit_message)}</code>\n"
            f"🔗 <b>Hash:</b> <code>{commit_hash[:8]}</code>{push_notice}",
            parse_mode="HTML",
        )

        # Check for next pending group for this repo
        await self._dispatch_next_pending(pending.repo_id)

    async def _handle_reject_single(self, query, group_id: str) -> None:
        """Reject and skip a single commit group."""
        pending = pending_manager.get_approval(group_id)
        if not pending:
            await query.edit_message_text("⚠️ <i>This approval request is no longer active.</i>", parse_mode="HTML")
            return

        group = pending.commit_group
        pending_manager.mark_approval_status(group_id, "rejected")

        await query.edit_message_text(
            f"❌ <b>Commit Group Rejected</b>\n\n"
            f"📁 <b>Repo:</b> <code>{html.escape(pending.repo_name)}</code>\n"
            f"📊 <b>Group:</b> {group.group_index} of {group.total_groups} (<i>{html.escape(group.group_name)}</i>)\n"
            f"Files were left uncommitted.",
            parse_mode="HTML",
        )

        await self._dispatch_next_pending(pending.repo_id)

    async def _handle_skip_repo(self, query, repo_id: str) -> None:
        """Skip all remaining commit groups for a repository."""
        cleared_count = pending_manager.clear_all_for_repo(repo_id)
        await query.edit_message_text(
            f"⏭️ <b>Repository Skipped</b>\n\n"
            f"Cleared {cleared_count} pending commit group(s) for this repository.",
            parse_mode="HTML",
        )

    async def _handle_approve_all(self, query, repo_id: str) -> None:
        """Approve, commit, and push ALL remaining pending commit groups for a repository."""
        pending_list = pending_manager.get_pending_groups_for_repo(repo_id)
        if not pending_list:
            await query.edit_message_text("⚠️ <i>No pending commit groups found for this repository.</i>", parse_mode="HTML")
            return

        committed_messages: list[str] = []
        repo_name = pending_list[0].repo_name
        repo_path = pending_list[0].repo_path

        git_mgr = GitManager(repo_path)

        for pending in pending_list:
            group = pending.commit_group
            file_paths = [f.path for f in group.files]

            try:
                git_mgr.stage_files(file_paths)
                git_mgr.commit_staged(group.suggested_commit_message)
                committed_messages.append(group.suggested_commit_message)
                pending_manager.mark_approval_status(pending.approval_id, "approved")
            except Exception as err:
                logger.error(f"Error during batch commit for {group.group_id}: {err}")

        # Push once after batch commits
        push_status = ""
        try:
            git_mgr.push_current_branch()
            push_status = " and pushed to remote origin"
        except Exception as push_err:
            push_status = f" (push warning: {push_err})"

        summary_lines = [f"• <code>{html.escape(msg)}</code>" for msg in committed_messages]
        await query.edit_message_text(
            f"🚀 <b>Approved All Commit Groups!</b>\n\n"
            f"📁 <b>Repo:</b> <code>{html.escape(repo_name)}</code>\n"
            f"Successfully created {len(committed_messages)} commit(s){push_status}:\n\n"
            + "\n".join(summary_lines),
            parse_mode="HTML",
        )

    async def _handle_reject_all(self, query, repo_id: str) -> None:
        """Reject and cancel ALL pending commit groups for a repository."""
        cleared_count = pending_manager.clear_all_for_repo(repo_id)
        await query.edit_message_text(
            f"🚫 <b>All Commit Groups Cancelled</b>\n\n"
            f"Cancelled all {cleared_count} pending commit group(s). No changes were committed.",
            parse_mode="HTML",
        )

    async def _dispatch_next_pending(self, repo_id: str) -> None:
        """Find and dispatch the next pending commit group for a repository if available."""
        from app.telegram.bot import telegram_bot_service

        remaining = pending_manager.get_pending_groups_for_repo(repo_id)
        if remaining:
            next_item = remaining[0]
            logger.info(f"Dispatching next pending group '{next_item.approval_id}' for repo '{repo_id}'")
            await telegram_bot_service.send_approval_request(
                repo_id=next_item.repo_id,
                repo_name=next_item.repo_name,
                branch=next_item.branch,
                group=next_item.commit_group,
            )
