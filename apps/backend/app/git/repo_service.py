import json
import logging
import os
import tempfile
from datetime import datetime, timezone
from hashlib import sha1
from pathlib import Path

from git import Repo
from git.exc import GitCommandError, InvalidGitRepositoryError, NoSuchPathError
from gitdb.exc import BadName

from app.config import settings
from app.core.exceptions import GitRepositoryError
from app.git.git_manager import GitManager
from app.models.schemas import RepositoryItem

logger = logging.getLogger("repopilot.git.service")


class RepositoryService:
    """
    High-level service managing registered Git repositories, persistence in repos.json, and state calculation.
    """

    def __init__(self, repo_file: Path | None = None):
        self.repo_file: Path = repo_file or settings.REPOS_FILE

    def load_repositories(self) -> list[dict]:
        """Load raw repository records from repos.json."""
        if not self.repo_file.exists():
            return []

        try:
            with self.repo_file.open("r", encoding="utf-8") as file:
                data = json.load(file)
            if isinstance(data, list):
                return [item for item in data if isinstance(item, dict)]
        except json.JSONDecodeError as err:
            logger.error(f"Failed to parse {self.repo_file}: {err}")

        return []

    def save_repositories(self, repositories: list[dict]) -> None:
        """Atomic write of repository list to repos.json storing only minimal metadata."""
        self.repo_file.parent.mkdir(parents=True, exist_ok=True)

        clean_records = []
        for repo in repositories:
            clean_records.append(
                {
                    "id": repo.get("id", ""),
                    "name": repo.get("name", ""),
                    "path": repo.get("path", ""),
                    "committerName": repo.get("committerName") or repo.get("lastCommitAuthor", ""),
                    "currentBranch": repo.get("currentBranch", "main"),
                    "branches": repo.get("branches", []),
                }
            )

        with tempfile.NamedTemporaryFile(
            "w",
            encoding="utf-8",
            dir=self.repo_file.parent,
            delete=False,
        ) as tmp:
            json.dump(clean_records, tmp, indent=4, ensure_ascii=False)
            tmp.write("\n")
            temp_path = Path(tmp.name)

        os.replace(temp_path, self.repo_file)

    def validate_repository_path(self, repo_path: str) -> Path:
        """
        Validate that the provided path exists, is a directory, and contains a valid Git repository.
        """
        path = Path(repo_path).expanduser().resolve()

        if not path.exists():
            raise GitRepositoryError(f"Repository path does not exist: '{repo_path}'")
        if not path.is_dir():
            raise GitRepositoryError(f"Provided path is not a directory: '{repo_path}'")

        try:
            Repo(path)
        except (InvalidGitRepositoryError, NoSuchPathError) as err:
            raise GitRepositoryError(f"Provided directory is not a valid Git repository: '{repo_path}'") from err

        return path

    def build_repository_item(self, repo_path: str) -> RepositoryItem:
        """
        Inspect local repository state and build a complete RepositoryItem model.
        """
        path = self.validate_repository_path(repo_path)
        git_mgr = GitManager(path)
        repo = git_mgr.repo

        # Branch
        try:
            branch = git_mgr.get_current_branch()
        except GitRepositoryError:
            branch = "detached"

        branches = self._get_branches(repo)

        # Ahead/Behind commit counts
        ahead, behind = self._get_ahead_behind(repo)

        # File stats
        staged_count = 0
        try:
            staged_count = len(repo.index.diff("HEAD"))
        except (GitCommandError, ValueError, BadName):
            pass

        changed_files = git_mgr.get_all_changed_files()
        modified_count = len(changed_files)

        # Status string
        status = "clean"
        if git_mgr.check_conflicts():
            status = "conflict"
        elif modified_count > 0 or staged_count > 0:
            status = "modified"

        # Remote origin URL
        remote_url = None
        try:
            remote_url = repo.remotes.origin.url
        except (AttributeError, IndexError, ValueError):
            pass

        # Last commit details
        last_msg, last_hash, last_date, last_author = self._get_last_commit(repo)
        repo_id = sha1(str(path).encode("utf-8")).hexdigest()[:12]

        return RepositoryItem(
            id=repo_id,
            name=path.name,
            path=str(path),
            committerName=last_author,
            currentBranch=branch,
            branches=branches,
            status=status,
            ahead=ahead,
            behind=behind,
            modifiedFiles=modified_count,
            stagedFiles=staged_count,
            remoteUrl=remote_url,
            lastCommitMessage=last_msg,
            lastCommitHash=last_hash,
            lastCommitDate=last_date,
            lastCommitAuthor=last_author,
        )

    def add_repository(self, repo_path: str) -> RepositoryItem:
        """Register a new repository path in repos.json."""
        path = self.validate_repository_path(repo_path)
        resolved_str = str(path)

        repos = self.load_repositories()
        if any(r.get("path") == resolved_str for r in repos):
            raise GitRepositoryError(f"Repository already registered: '{resolved_str}'")

        item = self.build_repository_item(resolved_str)
        repos.append(item.model_dump())
        self.save_repositories(repos)
        logger.info(f"Registered new repository '{item.name}' at '{item.path}'")
        return item

    def remove_repository(self, repo_path_or_id: str) -> bool:
        """Remove a registered repository by path or ID from repos.json."""
        repos = self.load_repositories()
        target_path = str(Path(repo_path_or_id).expanduser().resolve()) if "/" in repo_path_or_id else repo_path_or_id

        filtered = [
            r for r in repos
            if r.get("path") != target_path and r.get("id") != repo_path_or_id
        ]

        if len(filtered) == len(repos):
            return False

        self.save_repositories(filtered)
        logger.info(f"Removed repository '{repo_path_or_id}' from repos.json")
        return True

    def list_repositories(self) -> list[RepositoryItem]:
        """Return all registered repositories with live status updates."""
        raw_list = self.load_repositories()
        results: list[RepositoryItem] = []

        for record in raw_list:
            rpath = record.get("path")
            if not isinstance(rpath, str):
                continue
            try:
                item = self.build_repository_item(rpath)
                results.append(item)
            except GitRepositoryError:
                # Path no longer valid or inaccessible, fallback to stored record
                try:
                    record["status"] = "error"
                    results.append(RepositoryItem(**record))
                except Exception:
                    pass

        return results

    def get_repository(self, repo_id: str) -> dict | None:
        """Return a registered repository by its current path-derived ID."""
        for repository in self.list_repositories():
            if repository.id == repo_id:
                return repository.model_dump()
        return None

    def _get_ahead_behind(self, repo: Repo) -> tuple[int, int]:
        try:
            branch = repo.active_branch
            tracking = branch.tracking_branch()
            if not tracking:
                return 0, 0
            ahead = sum(1 for _ in repo.iter_commits(f"{tracking}..{branch}"))
            behind = sum(1 for _ in repo.iter_commits(f"{branch}..{tracking}"))
            return ahead, behind
        except Exception:
            return 0, 0

    def _get_last_commit(self, repo: Repo) -> tuple[str, str, str, str]:
        try:
            commit = repo.head.commit
            dt = datetime.fromtimestamp(commit.committed_date, tz=timezone.utc).isoformat()
            first_line = commit.message.strip().splitlines()[0] if commit.message else ""
            return first_line, commit.hexsha, dt, commit.author.name or ""
        except Exception:
            return "No commits yet", "", datetime.now(tz=timezone.utc).isoformat(), ""

    def _get_branches(self, repo: Repo) -> list[str]:
        try:
            return [head.name for head in repo.heads]
        except Exception:
            return []
