import json
import os
import tempfile
from pathlib import Path

from git import Repo
from git.exc import GitCommandError, InvalidGitRepositoryError, NoSuchPathError

from app.config import settings


class RepositoryService:
    def __init__(self):
        self.repo_file: Path = settings.REPOS_FILE

    def load_repositories(self) -> list[dict]:
        """
        Load all repositories from repos.json
        """

        if not self.repo_file.exists():
            return []

        try:
            with self.repo_file.open("r", encoding="utf-8") as file:
                repositories = json.load(file)

        except json.JSONDecodeError:
            return []

        if not isinstance(repositories, list):
            return []

        return [repo for repo in repositories if isinstance(repo, dict)]

    def save_repositories(self, repositories: list[dict]) -> None:
        """
        Save repositories to repos.json
        """

        self.repo_file.parent.mkdir(parents=True, exist_ok=True)

        with tempfile.NamedTemporaryFile(
            "w",
            encoding="utf-8",
            dir=self.repo_file.parent,
            delete=False,
        ) as file:
            json.dump(
                repositories,
                file,
                indent=4,
                ensure_ascii=False,
            )
            file.write("\n")
            temp_file = Path(file.name)

        os.replace(temp_file, self.repo_file)

    def validate_repository(self, repo_path: str) -> Path:
        """
        Validate repository path.
        """

        path = Path(repo_path).expanduser().resolve()

        if not path.exists():
            raise FileNotFoundError("Repository path does not exist.")

        if not path.is_dir():
            raise NotADirectoryError("Provided path is not a directory.")

        try:
            Repo(path)

        except (InvalidGitRepositoryError, NoSuchPathError):
            raise ValueError("Provided path is not a valid Git repository.")

        return path

    def repository_exists(self, repo_path: str) -> bool:
        """
        Check whether repository already exists.
        """

        repositories = self.load_repositories()

        path = str(Path(repo_path).expanduser().resolve())

        return any(repo.get("path") == path for repo in repositories)

    def get_current_branch(self, repo: Repo) -> str | None:
        """
        Return current branch name when available.
        """

        try:
            return repo.active_branch.name

        except (TypeError, GitCommandError, ValueError):
            return None

    def add_repository(self, repo_path: str) -> dict:
        """
        Add a new repository.
        """

        path = self.validate_repository(repo_path)

        if self.repository_exists(str(path)):
            raise ValueError("Repository already exists.")

        repo = Repo(path)

        repository = {
            "name": path.name,
            "path": str(path),
            "branch": self.get_current_branch(repo),
        }

        repositories = self.load_repositories()
        repositories.append(repository)

        self.save_repositories(repositories)

        return repository

    def remove_repository(self, repo_path: str) -> bool:
        """
        Remove repository by path.
        """

        path = str(Path(repo_path).expanduser().resolve())

        repositories = self.load_repositories()

        updated = [
            repo
            for repo in repositories
            if repo.get("path") != path
        ]

        if len(updated) == len(repositories):
            return False

        self.save_repositories(updated)

        return True

    def list_repositories(self) -> list[dict]:
        """
        Return all repositories.
        """

        return self.load_repositories()

    def get_repository(self, repo_path: str) -> dict | None:
        """
        Get repository by path.
        """

        path = str(Path(repo_path).expanduser().resolve())

        repositories = self.load_repositories()

        for repo in repositories:
            if repo.get("path") == path:
                return repo

        return None
