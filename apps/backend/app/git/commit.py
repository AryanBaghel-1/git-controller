from datetime import datetime, timezone
from pathlib import Path

from git import Repo
from git.exc import GitCommandError
from gitdb.exc import BadName

from app.ai.generator import CommitMessageGenerator
from app.git.repo_service import RepositoryService


class CommitService:
    def __init__(
        self,
        repository_service: RepositoryService | None = None,
        message_generator: CommitMessageGenerator | None = None,
    ):
        self.repository_service = repository_service or RepositoryService()
        self.message_generator = message_generator or CommitMessageGenerator()

    def resolve_repo(self, repo_id: str) -> tuple[dict, Repo]:
        repository = self.repository_service.get_repository(repo_id)

        if repository is None:
            raise ValueError("Repository not found.")

        return repository, Repo(repository["path"])

    def changed_files(self, repo_id: str) -> list[dict]:
        _, repo = self.resolve_repo(repo_id)
        files: dict[str, dict] = {}

        try:
            staged_diff = repo.index.diff("HEAD")
        except (GitCommandError, ValueError, BadName):
            staged_diff = []

        for diff in staged_diff:
            path = diff.b_path or diff.a_path

            if path is None:
                continue

            files[path] = {
                "path": path,
                "status": self._status_from_diff(diff.change_type),
                "additions": 0,
                "deletions": 0,
                "staged": True,
            }

        for diff in repo.index.diff(None):
            path = diff.b_path or diff.a_path

            if path is None:
                continue

            files[path] = {
                "path": path,
                "status": self._status_from_diff(diff.change_type),
                "additions": 0,
                "deletions": 0,
                "staged": False,
            }

        for path in repo.untracked_files:
            files[path] = {
                "path": path,
                "status": "untracked",
                "additions": 0,
                "deletions": 0,
                "staged": False,
            }

        return sorted(files.values(), key=lambda item: item["path"])

    def list_commits(self, repo_id: str, limit: int = 25) -> list[dict]:
        repository, repo = self.resolve_repo(repo_id)
        commits = []

        try:
            repo_commits = repo.iter_commits(max_count=limit)

        except (GitCommandError, ValueError, BadName):
            return []

        for commit in repo_commits:
            stats = commit.stats.total
            commits.append(
                {
                    "hash": commit.hexsha,
                    "shortHash": commit.hexsha[:7],
                    "message": commit.message.strip().splitlines()[0],
                    "author": commit.author.name,
                    "authorEmail": commit.author.email,
                    "date": datetime.fromtimestamp(
                        commit.committed_date,
                        tz=timezone.utc,
                    ).isoformat(),
                    "repoId": repository["id"],
                    "repoName": repository["name"],
                    "branch": repository["currentBranch"],
                    "filesChanged": stats.get("files", 0),
                    "additions": stats.get("insertions", 0),
                    "deletions": stats.get("deletions", 0),
                }
            )

        return commits

    def generate_message(self, repo_id: str) -> str:
        return self.message_generator.generate(self.diff_summary(repo_id))

    def commit(self, repo_id: str, message: str, stage_all: bool = True) -> dict:
        repository, repo = self.resolve_repo(repo_id)

        if stage_all:
            repo.git.add(A=True)

        if not self.has_staged_changes(repo):
            raise ValueError("No staged changes available to commit.")

        commit = repo.index.commit(message)
        refreshed_repository = self.repository_service.build_repository(
            repository["path"],
        )

        return {
            "repository": refreshed_repository,
            "commit": {
                "hash": commit.hexsha,
                "shortHash": commit.hexsha[:7],
                "message": message,
                "author": commit.author.name,
                "authorEmail": commit.author.email,
                "date": datetime.fromtimestamp(
                    commit.committed_date,
                    tz=timezone.utc,
                ).isoformat(),
                "repoId": refreshed_repository["id"],
                "repoName": refreshed_repository["name"],
                "branch": refreshed_repository["currentBranch"],
                "filesChanged": commit.stats.total.get("files", 0),
                "additions": commit.stats.total.get("insertions", 0),
                "deletions": commit.stats.total.get("deletions", 0),
            },
        }

    def diff_summary(self, repo_id: str) -> str:
        _, repo = self.resolve_repo(repo_id)
        files = self.changed_files(repo_id)

        if not files:
            return "No changed files."

        file_lines = [
            f"- {file['status']}: {file['path']}"
            for file in files[:50]
        ]

        try:
            diff = repo.git.diff("--stat", "HEAD")

        except GitCommandError:
            diff = ""

        return "\n".join([*file_lines, "", diff]).strip()

    def has_staged_changes(self, repo: Repo) -> bool:
        try:
            return bool(repo.index.diff("HEAD"))

        except (GitCommandError, ValueError, BadName):
            return bool(repo.index.entries)

    def _status_from_diff(self, change_type: str | None) -> str:
        status_map = {
            "A": "added",
            "D": "deleted",
            "M": "modified",
            "R": "renamed",
        }

        return status_map.get(change_type or "M", "modified")
