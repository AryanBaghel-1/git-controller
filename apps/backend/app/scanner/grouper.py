import json
import logging
import uuid
from pathlib import Path

from app.ai.client import OllamaClient
from app.ai.prompts import SEMANTIC_GROUPING_SYSTEM_PROMPT, SEMANTIC_GROUPING_USER_PROMPT
from app.models.schemas import GitFileChange, SemanticCommitGroup

logger = logging.getLogger("repopilot.scanner.grouper")


class SemanticGrouper:
    """
    Intelligent change grouping engine that splits file changes into meaningful semantic commit groups.
    """

    def __init__(self, ai_client: OllamaClient | None = None):
        self.ai_client = ai_client or OllamaClient()

    def group_changes(
        self,
        files: list[GitFileChange],
        max_files_per_group: int = 8,
    ) -> list[SemanticCommitGroup]:
        """
        Group changed files into semantic commit groups.

        :param files: List of GitFileChange objects.
        :param max_files_per_group: Target upper limit for files in a single commit group.
        :return: List of populated SemanticCommitGroup instances.
        """
        if not files:
            return []

        # If 3 or fewer total files, keep them together in a single group unless completely unrelated
        if len(files) <= 3:
            category_name = self._determine_single_category_name(files)
            return [
                SemanticCommitGroup(
                    group_id=str(uuid.uuid4())[:8],
                    group_name=category_name,
                    files=files,
                    group_index=1,
                    total_groups=1,
                )
            ]

        # 1. Primary Heuristic Path Grouping
        grouped_dict = self._heuristic_grouping(files)

        # 2. Flatten or merge tiny groups if necessary
        merged_groups = self._merge_small_groups(grouped_dict)

        # Build output SemanticCommitGroup list
        total_groups = len(merged_groups)
        result_groups: list[SemanticCommitGroup] = []

        for idx, (group_name, group_files) in enumerate(merged_groups.items(), start=1):
            group_id = str(uuid.uuid4())[:8]
            result_groups.append(
                SemanticCommitGroup(
                    group_id=group_id,
                    group_name=group_name,
                    files=group_files,
                    group_index=idx,
                    total_groups=total_groups,
                )
            )

        logger.info(
            f"Split {len(files)} changed file(s) into {len(result_groups)} semantic commit group(s)."
        )
        return result_groups

    def _heuristic_grouping(
        self, files: list[GitFileChange]
    ) -> dict[str, list[GitFileChange]]:
        """
        Categorize files into semantic categories using directory names and file extensions.
        """
        categories: dict[str, list[GitFileChange]] = {
            "Authentication & Security": [],
            "Database & Models": [],
            "API Services & Controllers": [],
            "UI & Components": [],
            "Documentation": [],
            "Tests & Specs": [],
            "Configuration & Build": [],
            "Core Logic & Modules": [],
        }

        for change in files:
            path_str = change.path.lower()
            p = Path(path_str)

            # Documentation
            if p.suffix in [".md", ".txt", ".rst", ".adoc"] or "doc" in path_str or "readme" in path_str:
                categories["Documentation"].append(change)

            # Tests
            elif "test" in path_str or "spec" in path_str or p.suffix in [".test.ts", ".spec.ts"]:
                categories["Tests & Specs"].append(change)

            # Authentication
            elif any(k in path_str for k in ["auth", "login", "jwt", "session", "permission", "user_service"]):
                categories["Authentication & Security"].append(change)

            # Database & Models
            elif any(k in path_str for k in ["db", "model", "schema", "entity", "migration", "prisma", "sql", "repository"]):
                categories["Database & Models"].append(change)

            # API Services
            elif any(k in path_str for k in ["api", "route", "controller", "endpoint", "server", "service"]):
                categories["API Services & Controllers"].append(change)

            # UI & Components
            elif any(k in path_str for k in ["ui", "component", "view", "page", "css", "scss", "style", "asset", "public"]):
                categories["UI & Components"].append(change)

            # Configuration & Build
            elif p.name in ["dockerfile", "makefile", "package.json", "pyproject.toml", "repos.json", "bun.lock"] or p.suffix in [".json", ".toml", ".yaml", ".yml", ".env", ".config"]:
                categories["Configuration & Build"].append(change)

            # Core / Fallback
            else:
                categories["Core Logic & Modules"].append(change)

        # Filter out empty categories
        return {cat: file_list for cat, file_list in categories.items() if file_list}

    def _merge_small_groups(
        self, groups: dict[str, list[GitFileChange]]
    ) -> dict[str, list[GitFileChange]]:
        """
        Merge categories with only 1 file into related larger categories to avoid over-fragmentation.
        """
        final_groups: dict[str, list[GitFileChange]] = {}
        miscellaneous: list[GitFileChange] = []

        for group_name, file_list in groups.items():
            if len(file_list) >= 2 or len(groups) <= 3:
                final_groups[group_name] = file_list
            else:
                miscellaneous.extend(file_list)

        if miscellaneous:
            if "Core Logic & Modules" in final_groups:
                final_groups["Core Logic & Modules"].extend(miscellaneous)
            else:
                final_groups["General Implementation"] = miscellaneous

        return final_groups

    def _determine_single_category_name(self, files: list[GitFileChange]) -> str:
        """Determine broad category name for small change sets."""
        heuristics = self._heuristic_grouping(files)
        if heuristics:
            return list(heuristics.keys())[0]
        return "General Changes"
