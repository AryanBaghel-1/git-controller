import asyncio
import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger

from app.config import settings
from app.scanner.scanner import RepositoryScanner

logger = logging.getLogger("repopilot.scheduler")


class RepositoryScheduler:
    """
    Background scheduler for running periodic repository scans.
    """

    def __init__(self, scanner: RepositoryScanner | None = None):
        self.scanner = scanner or RepositoryScanner()
        self.scheduler = AsyncIOScheduler()
        self._job_id = "repopilot_scan_job"

    def start(self) -> None:
        """Start the background scan scheduler."""
        interval_hours = settings.SCAN_INTERVAL_HOURS
        logger.info(f"Starting RepositoryScheduler (Interval: {interval_hours} hour(s))...")

        trigger = IntervalTrigger(hours=interval_hours)
        self.scheduler.add_job(
            func=self._run_scan_job,
            trigger=trigger,
            id=self._job_id,
            replace_existing=True,
            name="RepoPilot Repository Background Scan",
        )
        self.scheduler.start()
        logger.info("RepositoryScheduler started successfully.")

        # Schedule an immediate initial scan asynchronously in event loop
        try:
            loop = asyncio.get_running_loop()
            loop.create_task(self.trigger_manual_scan())
        except RuntimeError:
            pass

    def stop(self) -> None:
        """Stop the background scheduler."""
        if self.scheduler.running:
            logger.info("Stopping RepositoryScheduler...")
            self.scheduler.shutdown(wait=False)
            logger.info("RepositoryScheduler stopped.")

    async def trigger_manual_scan(self) -> dict[str, int]:
        """Trigger an immediate scan execution outside the scheduled interval."""
        logger.info("Manual repository scan triggered.")
        return await self.scanner.scan_all_repositories()

    async def _run_scan_job(self) -> None:
        """Internal callback wrapper for scheduled job execution."""
        try:
            await self.scanner.scan_all_repositories()
        except Exception as err:
            logger.error(f"Error during scheduled repository scan: {err}")
