from datetime import datetime, timezone
from pathlib import Path

from git import Repo
from git.exc import GitCommandError
from gitdb.exc import BadName

from app.ai.generator import CommitMessageGenerator
from app.git.git_manager import GitManager
from app.git.repo_service import RepositoryService


class CommitService:
    def __init__(
        self,
        repository_service: RepositoryService | None = None,
        message_generator: CommitMessageGenerator | None = None,
    ):
        self.repository_service = repository_service or RepositoryService()
        self.message_generator = message_generator or CommitMessageGenerator()
        self.session_commits: list[dict] = []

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

    def list_commits(
        self,
        repo_id: str,
        limit: int | None = 25,
        pushed_only: bool = False,
        all_branches: bool = False,
    ) -> list[dict]:
        repository, repo = self.resolve_repo(repo_id)
        commits = []
        if pushed_only and all_branches:
            commit_refs = self._remote_tracking_refs(repo)
        elif pushed_only:
            tracking_ref = self._tracking_ref(repo)
            commit_refs = [(tracking_ref, repository["currentBranch"])] if tracking_ref else []
        else:
            commit_refs = [("HEAD", repository["currentBranch"])]

        seen: set[tuple[str, str]] = set()
        for commit_ref, branch_name in commit_refs:
            try:
                repo_commits = (
                    repo.iter_commits(commit_ref)
                    if limit is None
                    else repo.iter_commits(commit_ref, max_count=limit)
                )
            except (GitCommandError, ValueError, BadName):
                continue

            for commit in repo_commits:
                key = (commit.hexsha, branch_name)
                if key in seen:
                    continue
                seen.add(key)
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
                        "branch": branch_name,
                        "filesChanged": stats.get("files", 0),
                        "additions": stats.get("insertions", 0),
                        "deletions": stats.get("deletions", 0),
                    }
                )

        commits.sort(key=lambda item: item["date"], reverse=True)
        return commits

    def generate_message(self, repo_id: str) -> str:
        repository, _ = self.resolve_repo(repo_id)
        git_manager = GitManager(repository["path"])
        files = git_manager.get_all_changed_files()
        diff = git_manager.get_diff_for_files([file.path for file in files])

        return self.message_generator.generate_commit_message(
            repo_name=repository["name"],
            branch_name=repository["currentBranch"],
            group_name="Current changes",
            files=files,
            git_diff=diff,
        )

    def commit(self, repo_id: str, message: str, stage_all: bool = True) -> dict:
        repository, repo = self.resolve_repo(repo_id)

        if stage_all:
            repo.git.add(A=True)

        if not self.has_staged_changes(repo):
            raise ValueError("No staged changes available to commit.")

        commit = repo.index.commit(message)
        refreshed_repository = self.repository_service.build_repository_item(
            repository["path"],
        ).model_dump()

        commit_data = {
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
        }
        self.session_commits.insert(0, commit_data)

        return {"repository": refreshed_repository, "commit": commit_data}

    def list_session_commits(self, pushed_only: bool = False) -> list[dict]:
        """Return commits created through this backend process, newest first."""
        commits = self.session_commits

        if pushed_only:
            commits = []
            for commit in self.session_commits:
                try:
                    _, repo = self.resolve_repo(commit["repoId"])
                    remote_refs = self._remote_tracking_refs(repo)
                    if any(self._is_ancestor_of(repo, commit["hash"], ref) for ref, _ in remote_refs):
                        commits.append(commit)
                except (KeyError, ValueError, BadName):
                    continue

        return sorted(commits, key=lambda item: item["date"], reverse=True)

    def _remote_tracking_refs(self, repo: Repo) -> list[tuple[str, str]]:
        return sorted(
            (ref.name, f"{remote.name}/{ref.remote_head}")
            for remote in repo.remotes
            for ref in remote.refs
            if ref.remote_head != "HEAD"
        )

    def _is_ancestor_of(self, repo: Repo, commit_hash: str, ref: str) -> bool:
        try:
            repo.git.merge_base("--is-ancestor", commit_hash, ref)
            return True
        except (GitCommandError, ValueError, BadName):
            return False

    def _tracking_ref(self, repo: Repo) -> str | None:
        try:
            tracking_branch = repo.active_branch.tracking_branch()
        except (TypeError, ValueError):
            return None

        return tracking_branch.name if tracking_branch else None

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
