from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class LastCommitInfo(BaseModel):
    """Details of the most recent commit in a repository."""

    message: str = Field(default="", description="Commit headline message")
    hash: str = Field(default="", description="Full SHA-1 hash of commit")
    date: str = Field(default="", description="ISO format commit date timestamp")
    author: str = Field(default="", description="Commit author name")


class RepositoryItem(BaseModel):
    """Complete schema for a registered Git repository."""

    id: str = Field(description="Unique 12-character SHA1 ID of repository path")
    name: str = Field(description="Display directory name of repository")
    path: str = Field(description="Absolute local filesystem path to repository")
    committerName: str = Field(default="", description="Name of last committer")
    currentBranch: str = Field(default="main", description="Active git branch name")
    branches: list[str] = Field(default_factory=list, description="List of local repository branches")
    status: Literal["clean", "modified", "untracked", "conflict", "error"] = Field(
        default="clean", description="Current git status state"
    )
    ahead: int = Field(default=0, description="Commits ahead of tracking remote")
    behind: int = Field(default=0, description="Commits behind tracking remote")
    modifiedFiles: int = Field(default=0, description="Count of modified/untracked files")
    stagedFiles: int = Field(default=0, description="Count of staged index files")
    remoteUrl: str | None = Field(default=None, description="Origin remote git URL if available")
    lastCommitMessage: str = Field(default="", description="Message of last commit")
    lastCommitHash: str = Field(default="", description="Hash of last commit")
    lastCommitDate: str = Field(default="", description="Date of last commit")
    lastCommitAuthor: str = Field(default="", description="Author of last commit")


class AddRepoRequest(BaseModel):
    """Payload for registering a new repository."""

    path: str = Field(..., description="Absolute local path to the Git repository")


class RemoveRepoRequest(BaseModel):
    """Payload for removing a registered repository."""

    path: str = Field(..., description="Absolute path or ID of the repository to remove")


class GitFileChange(BaseModel):
    """Representation of a single file change in a Git working tree."""

    path: str = Field(..., description="Relative file path from repository root")
    status: Literal["added", "modified", "deleted", "renamed", "untracked"] = Field(
        ..., description="File modification status"
    )
    old_path: str | None = Field(default=None, description="Original path if renamed")


class SemanticCommitGroup(BaseModel):
    """Semantic grouping of changes intended for a single commit."""

    group_id: str = Field(..., description="Unique ID for this commit group")
    group_name: str = Field(..., description="Semantic group category (e.g. Auth, DB, UI)")
    files: list[GitFileChange] = Field(..., description="List of file changes in this group")
    suggested_commit_message: str = Field(
        default="", description="AI-generated Git convention commit message"
    )
    summary: str = Field(
        default="", description="AI-generated bulleted summary of changes"
    )
    group_index: int = Field(default=1, description="1-indexed sequence number of group")
    total_groups: int = Field(default=1, description="Total count of groups in scan cycle")


class PendingApproval(BaseModel):
    """State record for a pending commit group awaiting Telegram user approval."""

    approval_id: str = Field(..., description="Unique pending approval identifier")
    repo_id: str = Field(..., description="Repository ID")
    repo_name: str = Field(..., description="Repository name")
    repo_path: str = Field(..., description="Absolute repository filesystem path")
    branch: str = Field(..., description="Active git branch")
    commit_group: SemanticCommitGroup = Field(..., description="Associated commit group details")
    status: Literal["pending", "approved", "rejected", "skipped"] = Field(
        default="pending", description="Approval decision state"
    )
    created_at: str = Field(
        default_factory=lambda: datetime.utcnow().isoformat(),
        description="ISO creation timestamp",
    )


class HealthResponse(BaseModel):
    """Health check endpoint response payload."""

    status: str = Field(default="ok")
    ollama: bool = Field(description="True if Ollama REST API is reachable")
    telegram: bool = Field(description="True if Telegram Bot token is set and valid")
    registered_repos_count: int = Field(description="Number of registered repositories")
    scan_interval_hours: int = Field(description="Configured scan interval in hours")


class TelegramTestRequest(BaseModel):
    """Request payload to trigger a Telegram test message."""

    message: str | None = Field(
        default=None, description="Optional custom text message for test dispatch"
    )


class MessageResponse(BaseModel):
    """Standard message response payload."""

    message: str
    details: dict | None = None
