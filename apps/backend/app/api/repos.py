from fastapi import APIRouter, HTTPException, status

from app.core.exceptions import GitRepositoryError
from app.git.repo_service import RepositoryService
from app.models.schemas import AddRepoRequest, MessageResponse, RemoveRepoRequest, RepositoryItem
from app.scanner.scanner import RepositoryScanner

router = APIRouter(tags=["Repositories"])


@router.get("/repos", response_model=list[RepositoryItem])
async def list_repositories() -> list[RepositoryItem]:
    """
    List all registered Git repositories with live status updates.
    """
    repo_service = RepositoryService()
    return repo_service.list_repositories()


@router.post("/repos", response_model=RepositoryItem, status_code=status.HTTP_201_CREATED)
async def add_repository(payload: AddRepoRequest) -> RepositoryItem:
    """
    Validate and register a new local Git repository.
    """
    repo_service = RepositoryService()
    try:
        return repo_service.add_repository(payload.path)
    except GitRepositoryError as err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=err.message,
        ) from err


@router.delete("/repos", response_model=MessageResponse)
async def remove_repository(payload: RemoveRepoRequest) -> MessageResponse:
    """
    Remove a registered Git repository from repos.json.
    """
    repo_service = RepositoryService()
    removed = repo_service.remove_repository(payload.path)
    if not removed:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Repository not found in repos.json: '{payload.path}'",
        )
    return MessageResponse(message=f"Successfully removed repository '{payload.path}'.")


@router.post("/repos/scan", response_model=MessageResponse)
async def trigger_scan() -> MessageResponse:
    """
    Trigger an immediate background scan cycle across all registered repositories.
    """
    scanner = RepositoryScanner()
    summary = await scanner.scan_all_repositories()
    return MessageResponse(
        message="Background scan completed successfully.",
        details=summary,
    )
