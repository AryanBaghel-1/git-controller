class RepoPilotException(Exception):
    """Base exception class for all RepoPilot backend errors."""

    def __init__(self, message: str, details: dict | None = None):
        super().__init__(message)
        self.message = message
        self.details = details or {}


class GitRepositoryError(RepoPilotException):
    """Raised when a Git operation fails or a repository path is invalid."""

    pass


class DetachedHeadError(GitRepositoryError):
    """Raised when operating on a repository in detached HEAD state."""

    pass


class MergeConflictError(GitRepositoryError):
    """Raised when unmerged blobs or merge conflicts exist in the repository."""

    pass


class OllamaClientError(RepoPilotException):
    """Raised when communication with Ollama REST API fails or times out."""

    pass


class TelegramServiceError(RepoPilotException):
    """Raised when sending messages or handling updates via Telegram fails."""

    pass


class StateManagementError(RepoPilotException):
    """Raised when pending approval state persistence or retrieval fails."""

    pass


class SemanticGroupingError(RepoPilotException):
    """Raised when semantic commit grouping fails."""

    pass
