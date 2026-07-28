import logging
from pathlib import Path
from git import Repo
from git.exc import GitCommandError, InvalidGitRepositoryError, NoSuchPathError
from gitdb.exc import BadName

from app.core.exceptions import DetachedHeadError, GitRepositoryError, MergeConflictError
from app.models.schemas import GitFileChange

logger = logging.getLogger("repopilot.git.manager")


class GitManager:
    """
    Low-level GitPython manager for repository inspection, diff analysis, and staging/committing/pushing changes.
    """

    def __init__(self, repo_path: str | Path):
        self.path = Path(repo_path).expanduser().resolve()
        self._repo: Repo | None = None

    @property
    def repo(self) -> Repo:
        """Get or initialize the GitPython Repo instance."""
        if self._repo is None:
            try:
                self._repo = Repo(self.path)
            except (InvalidGitRepositoryError, NoSuchPathError) as err:
                raise GitRepositoryError(f"Invalid Git repository at path: {self.path}") from err
        return self._repo

    def get_current_branch(self) -> str:
        """
        Get the current active branch name.
        :raises DetachedHeadError: If repository is in detached HEAD state.
        """
        try:
            return self.repo.active_branch.name
        except TypeError as err:
            raise DetachedHeadError(f"Repository at {self.path} is in detached HEAD state.") from err
        except GitCommandError as err:
            raise GitRepositoryError(f"Failed to retrieve current branch: {err}") from err

    def check_conflicts(self) -> bool:
        """Check if the working tree has unmerged merge conflicts."""
        try:
            return bool(self.repo.index.unmerged_blobs())
        except Exception:
            return False

    def get_all_changed_files(self) -> list[GitFileChange]:
        """
        Retrieve all uncommitted file changes (modified, added, deleted, renamed, untracked).
        """
        if self.check_conflicts():
            raise MergeConflictError(f"Repository at {self.path} contains unmerged merge conflicts.")

        file_map: dict[str, GitFileChange] = {}

        # 1. Unstaged changes in working tree relative to Index
        try:
            worktree_diffs = self.repo.index.diff(None)
            for diff in worktree_diffs:
                path = diff.b_path or diff.a_path
                if not path:
                    continue

                status_char = diff.change_type
                status_str = "modified"
                if status_char == "A":
                    status_str = "added"
                elif status_char == "D":
                    status_str = "deleted"
                elif status_char == "R":
                    status_str = "renamed"

                file_map[path] = GitFileChange(
                    path=path,
                    status=status_str,
                    old_path=diff.a_path if status_char == "R" else None,
                )
        except (GitCommandError, ValueError, BadName) as err:
            logger.warning(f"Error reading unstaged index diff: {err}")

        # 2. Staged changes in Index relative to HEAD
        try:
            staged_diffs = self.repo.index.diff("HEAD")
            for diff in staged_diffs:
                path = diff.b_path or diff.a_path
                if not path:
                    continue

                status_char = diff.change_type
                status_str = "modified"
                if status_char == "A":
                    status_str = "added"
                elif status_char == "D":
                    status_str = "deleted"
                elif status_char == "R":
                    status_str = "renamed"

                if path not in file_map:
                    file_map[path] = GitFileChange(
                        path=path,
                        status=status_str,
                        old_path=diff.a_path if status_char == "R" else None,
                    )
        except (GitCommandError, ValueError, BadName):
            # Repository may have no HEAD commit yet
            pass

        # 3. Untracked files
        try:
            for untracked_path in self.repo.untracked_files:
                if untracked_path not in file_map:
                    file_map[untracked_path] = GitFileChange(
                        path=untracked_path,
                        status="untracked",
                    )
        except GitCommandError as err:
            logger.warning(f"Error reading untracked files: {err}")

        return sorted(file_map.values(), key=lambda item: item.path)

    def get_diff_for_files(self, file_paths: list[str]) -> str:
        """
        Get combined text diff output for a specific list of relative file paths.
        """
        if not file_paths:
            return ""

        diff_chunks: list[str] = []

        try:
            # Diff against HEAD for modified/staged/deleted files
            cmd_args = ["--"] + file_paths
            diff_text = self.repo.git.diff("HEAD", *cmd_args)
            if diff_text.strip():
                diff_chunks.append(diff_text)
        except GitCommandError:
            try:
                # Fallback diff without HEAD (e.g. initial commit)
                diff_text = self.repo.git.diff(*file_paths)
                if diff_text.strip():
                    diff_chunks.append(diff_text)
            except GitCommandError:
                pass

        # For untracked files, read snippet content
        for fpath in file_paths:
            full_path = self.path / fpath
            if full_path.exists() and fpath in self.repo.untracked_files:
                try:
                    if full_path.is_file() and full_path.stat().st_size < 50000:
                        content = full_path.read_text(encoding="utf-8", errors="replace")
                        diff_chunks.append(f"--- /dev/null\n+++ b/{fpath}\n@@ -0,0 +1,{len(content.splitlines())} @@\n" + content[:1500])
                except Exception as err:
                    logger.debug(f"Could not read untracked file {fpath}: {err}")

        return "\n\n".join(diff_chunks).strip()

    def stage_files(self, file_paths: list[str]) -> None:
        """
        Stage specific file paths into Git index (git add <file_paths>).
        """
        if not file_paths:
            return
        logger.info(f"Staging {len(file_paths)} file(s) in {self.path.name}")
        try:
            self.repo.git.add(file_paths)
        except GitCommandError as err:
            raise GitRepositoryError(f"Failed to stage files {file_paths}: {err}") from err

    def commit_staged(self, message: str) -> str:
        """
        Commit currently staged files with given commit message.
        :return: Full SHA-1 commit hash.
        """
        if not message or not message.strip():
            raise GitRepositoryError("Commit message cannot be empty.")

        logger.info(f"Committing staged changes in {self.path.name} with message: '{message}'")
        try:
            commit_obj = self.repo.index.commit(message.strip())
            return commit_obj.hexsha
        except GitCommandError as err:
            raise GitRepositoryError(f"Git commit failed: {err}") from err

    def push_current_branch(self) -> None:
        """
        Push current active branch to tracking remote (origin).
        """
        branch = self.get_current_branch()
        try:
            origin = self.repo.remote(name="origin")
        except (ValueError, IndexError) as err:
            logger.warning(f"No origin remote configured for {self.path.name}: {err}")
            return

        logger.info(f"Pushing branch '{branch}' to origin remote for {self.path.name}")
        try:
            push_info = origin.push(refspec=f"{branch}:{branch}")
            for info in push_info:
                if info.flags & info.ERROR:
                    raise GitRepositoryError(f"Git push failed for {self.path.name}: {info.summary}")
        except GitCommandError as err:
            raise GitRepositoryError(f"Git push execution failed: {err}") from err
