import json
import logging
import os
import tempfile
import threading
from pathlib import Path

from app.config import settings
from app.core.exceptions import StateManagementError
from app.models.schemas import PendingApproval, SemanticCommitGroup

logger = logging.getLogger("repopilot.state.pending")


class PendingApprovalManager:
    """
    Thread-safe, file-backed state manager for pending commit approval queues.
    """

    def __init__(self, state_file: Path | None = None):
        self.state_file: Path = state_file or settings.PENDING_STATE_FILE
        self._lock = threading.Lock()
        self._pending_dict: dict[str, PendingApproval] = {}
        self._load_state()

    def _load_state(self) -> None:
        """Load pending approvals from state file on startup."""
        if not self.state_file.exists():
            return

        try:
            with self.state_file.open("r", encoding="utf-8") as f:
                data = json.load(f)

            if isinstance(data, dict):
                for approval_id, raw_record in data.items():
                    try:
                        approval = PendingApproval(**raw_record)
                        if approval.status == "pending":
                            self._pending_dict[approval_id] = approval
                    except Exception as err:
                        logger.warning(f"Could not parse pending record '{approval_id}': {err}")

            logger.info(f"Loaded {len(self._pending_dict)} active pending approval(s) from state file.")

        except Exception as err:
            logger.error(f"Failed to read pending state file {self.state_file}: {err}")

    def _save_state(self) -> None:
        """Atomic write of pending approval state dictionary to JSON disk file."""
        self.state_file.parent.mkdir(parents=True, exist_ok=True)

        try:
            dump_data = {
                aid: item.model_dump()
                for aid, item in self._pending_dict.items()
                if item.status == "pending"
            }

            with tempfile.NamedTemporaryFile(
                "w",
                encoding="utf-8",
                dir=self.state_file.parent,
                delete=False,
            ) as tmp:
                json.dump(dump_data, tmp, indent=2, ensure_ascii=False)
                tmp.write("\n")
                temp_path = Path(tmp.name)

            os.replace(temp_path, self.state_file)

        except Exception as err:
            raise StateManagementError(f"Failed to persist pending approvals to disk: {err}") from err

    def is_repo_processing(self, repo_id: str) -> bool:
        """Check if a repository currently has pending approvals in queue."""
        with self._lock:
            return any(
                p.repo_id == repo_id and p.status == "pending"
                for p in self._pending_dict.values()
            )

    def add_pending_group(
        self,
        repo_id: str,
        repo_name: str,
        repo_path: str,
        branch: str,
        commit_group: SemanticCommitGroup,
    ) -> PendingApproval:
        """Add a new commit group to pending approval queue."""
        approval_id = commit_group.group_id
        pending_item = PendingApproval(
            approval_id=approval_id,
            repo_id=repo_id,
            repo_name=repo_name,
            repo_path=repo_path,
            branch=branch,
            commit_group=commit_group,
            status="pending",
        )

        with self._lock:
            self._pending_dict[approval_id] = pending_item
            self._save_state()

        logger.info(
            f"Enqueued pending approval '{approval_id}' for repo '{repo_name}' (Group {commit_group.group_index}/{commit_group.total_groups})"
        )
        return pending_item

    def get_approval(self, approval_id: str) -> PendingApproval | None:
        """Retrieve a pending approval record by ID."""
        with self._lock:
            return self._pending_dict.get(approval_id)

    def get_pending_groups_for_repo(self, repo_id: str) -> list[PendingApproval]:
        """Get all pending approval records for a given repository ordered by group index."""
        with self._lock:
            items = [
                p for p in self._pending_dict.values()
                if p.repo_id == repo_id and p.status == "pending"
            ]
            return sorted(items, key=lambda x: x.commit_group.group_index)

    def mark_approval_status(
        self,
        approval_id: str,
        status: str,
    ) -> PendingApproval | None:
        """Update status of a pending approval record."""
        with self._lock:
            item = self._pending_dict.get(approval_id)
            if item:
                item.status = status # type: ignore
                if status != "pending":
                    del self._pending_dict[approval_id]
                self._save_state()
                return item
        return None

    def clear_all_for_repo(self, repo_id: str) -> int:
        """Clear/reject all pending approvals for a given repository."""
        with self._lock:
            to_remove = [
                aid for aid, p in self._pending_dict.items()
                if p.repo_id == repo_id
            ]
            for aid in to_remove:
                del self._pending_dict[aid]

            if to_remove:
                self._save_state()

            logger.info(f"Cleared {len(to_remove)} pending approval(s) for repo '{repo_id}'")
            return len(to_remove)


# Global singleton instance
pending_manager = PendingApprovalManager()
