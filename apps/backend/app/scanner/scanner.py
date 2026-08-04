import asyncio
import logging

from app.ai.generator import CommitMessageGenerator
from app.core.exceptions import GitRepositoryError
from app.git.git_manager import GitManager
from app.git.repo_service import RepositoryService
from app.scanner.grouper import SemanticGrouper
from app.state.pending_manager import pending_manager
from app.telegram.bot import telegram_bot_service

logger = logging.getLogger("repopilot.scanner")


class RepositoryScanner:
    """
    Automatic scanner that monitors registered Git repositories and dispatches commit approvals via Telegram.
    """

    def __init__(
        self,
        repo_service: RepositoryService | None = None,
        grouper: SemanticGrouper | None = None,
        generator: CommitMessageGenerator | None = None,
    ):
        self.repo_service = repo_service or RepositoryService()
        self.grouper = grouper or SemanticGrouper()
        self.generator = generator or CommitMessageGenerator()

    async def scan_all_repositories(self) -> dict[str, int]:
        """
        Scan all registered repositories in repos.json and process changed ones.
        :return: Summary dict of total repos scanned, skipped, and processed.
        """
        logger.info("Starting background repository scan cycle...")
        repos = self.repo_service.load_repositories()

        scanned = 0
        skipped = 0
        processed = 0

        for repo_record in repos:
            repo_path = repo_record.get("path")
            if not repo_path or not isinstance(repo_path, str):
                continue

            scanned += 1
            try:
                result = await self.process_repository(repo_path)
                if result:
                    processed += 1
                else:
                    skipped += 1
            except Exception as err:
                logger.error(f"Error scanning repository '{repo_path}': {err}")
                skipped += 1

        logger.info(
            f"Scan cycle completed. Total: {scanned}, Processed: {processed}, Skipped: {skipped}"
        )
        return {"scanned": scanned, "processed": processed, "skipped": skipped}

    async def process_repository(self, repo_path: str) -> bool:
        """
        Process a single repository: detect changes -> group -> AI message -> enqueue state -> notify Telegram.
        """
        try:
            repo_item = self.repo_service.build_repository_item(repo_path)
        except GitRepositoryError as err:
            logger.warning(f"Skipping invalid repository '{repo_path}': {err}")
            return False

        repo_id = repo_item.id
        repo_name = repo_item.name

        # Skip clean repositories
        if repo_item.modifiedFiles == 0 and repo_item.stagedFiles == 0:
            logger.debug(f"Repository '{repo_name}' is clean. Skipping.")
            return False

        # Skip repositories with active pending approvals in queue
        if pending_manager.is_repo_processing(repo_id):
            logger.info(
                f"Repository '{repo_name}' already has active pending approvals in queue. Skipping scan."
            )
            return False

        git_mgr = GitManager(repo_item.path)

        # Retrieve uncommitted changes
        try:
            changed_files = git_mgr.get_all_changed_files()
        except GitRepositoryError as err:
            logger.warning(f"Cannot get changed files for '{repo_name}': {err}")
            return False

        if not changed_files:
            return False

        logger.info(f"Repository '{repo_name}' has {len(changed_files)} changed file(s). Grouping...")

        # 1. Split changes into semantic commit groups
        groups = self.grouper.group_changes(changed_files)

        if not groups:
            return False

        branch_name = repo_item.currentBranch

        # 2. Enrich each group with AI commit message & summary, then enqueue in pending manager
        enqueued_approvals = []
        for group in groups:
            file_paths = [f.path for f in group.files]
            diff_text = git_mgr.get_diff_for_files(file_paths)

            # Generate AI Commit Message via Ollama (qwen3:8b)
            msg = self.generator.generate_commit_message(
                repo_name=repo_name,
                branch_name=branch_name,
                group_name=group.group_name,
                files=group.files,
                git_diff=diff_text,
            )
            group.suggested_commit_message = msg

            # Generate AI Summary via Ollama
            summary = self.generator.generate_commit_summary(
                group_name=group.group_name,
                files=group.files,
                git_diff=diff_text,
            )
            group.summary = summary

            # Add to state manager
            pending_item = pending_manager.add_pending_group(
                repo_id=repo_id,
                repo_name=repo_name,
                repo_path=repo_item.path,
                branch=branch_name,
                commit_group=group,
            )
            enqueued_approvals.append(pending_item)

        # 3. Send Telegram approval prompt for Group 1
        if enqueued_approvals and telegram_bot_service.is_configured():
            first_group = enqueued_approvals[0].commit_group
            await telegram_bot_service.send_approval_request(
                repo_id=repo_id,
                repo_name=repo_name,
                branch=branch_name,
                group=first_group,
            )

        return True
