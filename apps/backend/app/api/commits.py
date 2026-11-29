from fastapi import APIRouter, HTTPException, Query, status
from pydantic import BaseModel, Field

from app.git.commit import CommitService

router = APIRouter(
    prefix="/repositories",
    tags=["Commits"],
)

commit_service = CommitService()


class CommitCreate(BaseModel):
    message: str = Field(min_length=1)
    stageAll: bool = True


@router.get(
    "/session-commits",
    status_code=status.HTTP_200_OK,
)
def list_session_commits(pushed_only: bool = False):
    """Return commits created since this backend process started."""
    return commit_service.list_session_commits(pushed_only=pushed_only)


@router.get(
    "/{repo_id}/files",
    status_code=status.HTTP_200_OK,
)
def get_changed_files(repo_id: str):
    """
    Return changed files for a repository.
    """

    try:
        return commit_service.changed_files(repo_id)

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        ) from e


@router.get(
    "/{repo_id}/commits",
    status_code=status.HTTP_200_OK,
)
def list_commits(
    repo_id: str,
    limit: int = Query(25, ge=1, le=100),
    pushed_only: bool = False,
    all_branches: bool = False,
    all_commits: bool = False,
):
    """
    Return recent commits for a repository.
    """

    try:
        return commit_service.list_commits(
            repo_id,
            None if all_commits else limit,
            pushed_only=pushed_only,
            all_branches=all_branches,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        ) from e


@router.post(
    "/{repo_id}/generate-commit-message",
    status_code=status.HTTP_200_OK,
)
def generate_commit_message(repo_id: str):
    """
    Generate a commit message from the current diff.
    """

    try:
        return {
            "message": commit_service.generate_message(repo_id),
        }

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        ) from e


@router.post(
    "/{repo_id}/commit",
    status_code=status.HTTP_201_CREATED,
)
def create_commit(repo_id: str, commit: CommitCreate):
    """
    Create a Git commit.
    """

    try:
        return commit_service.commit(
            repo_id=repo_id,
            message=commit.message,
            stage_all=commit.stageAll,
        )

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        ) from e
