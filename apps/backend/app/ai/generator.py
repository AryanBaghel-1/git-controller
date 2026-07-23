import logging
from app.ai.client import OllamaClient
from app.ai.prompts import (
    COMMIT_MESSAGE_SYSTEM_PROMPT,
    COMMIT_MESSAGE_USER_PROMPT,
    COMMIT_SUMMARY_SYSTEM_PROMPT,
    COMMIT_SUMMARY_USER_PROMPT,
)
from app.core.exceptions import OllamaClientError
from app.models.schemas import GitFileChange

logger = logging.getLogger("repopilot.ai.generator")


class CommitMessageGenerator:
    """
    High-level generator service for creating Conventional Commit messages and change summaries using Ollama.
    """

    def __init__(self, ai_client: OllamaClient | None = None):
        self.ai_client = ai_client or OllamaClient()

    def generate_commit_message(
        self,
        repo_name: str,
        branch_name: str,
        group_name: str,
        files: list[GitFileChange],
        git_diff: str,
    ) -> str:
        """
        Generate a single-line conventional commit message using local Ollama LLM with deterministic fallbacks.
        """
        file_list_str = "\n".join([f"- {f.status}: {f.path}" for f in files])
        user_prompt = COMMIT_MESSAGE_USER_PROMPT.format(
            repo_name=repo_name,
            branch_name=branch_name,
            group_name=group_name,
            file_count=len(files),
            file_list=file_list_str,
            git_diff=git_diff[:4000] if git_diff else "No binary diff content",
        )

        try:
            raw_response = self.ai_client.generate(
                prompt=user_prompt,
                system_prompt=COMMIT_MESSAGE_SYSTEM_PROMPT,
                temperature=0.2,
            )

            # Post-process response to ensure single line, clean conventional commit format
            cleaned = self._clean_commit_message(raw_response)
            if cleaned:
                logger.info(f"Generated commit message: '{cleaned}'")
                return cleaned

        except OllamaClientError as err:
            logger.warning(f"Ollama generation failed ({err}). Using fallback commit message.")

        return self._generate_fallback_commit_message(group_name, files)

    def generate_commit_summary(
        self,
        group_name: str,
        files: list[GitFileChange],
        git_diff: str,
    ) -> str:
        """
        Generate a short bulleted summary of key changes for Telegram notification messages.
        """
        file_list_str = "\n".join([f"- {f.status}: {f.path}" for f in files])
        user_prompt = COMMIT_SUMMARY_USER_PROMPT.format(
            group_name=group_name,
            file_list=file_list_str,
            git_diff=git_diff[:3000] if git_diff else "Summary unavailable",
        )

        try:
            raw_summary = self.ai_client.generate(
                prompt=user_prompt,
                system_prompt=COMMIT_SUMMARY_SYSTEM_PROMPT,
                temperature=0.3,
            )
            cleaned_summary = raw_summary.strip()
            if cleaned_summary:
                return cleaned_summary

        except OllamaClientError:
            logger.warning("Failed to generate AI summary. Using fallback summary.")

        # Fallback bulleted summary
        summary_lines = [f"• Modified {len(files)} files in category '{group_name}'"]
        for f in files[:4]:
            summary_lines.append(f"• {f.status.capitalize()} `{f.path}`")
        if len(files) > 4:
            summary_lines.append(f"• And {len(files) - 4} other file(s)")
        return "\n".join(summary_lines)

    def _clean_commit_message(self, text: str) -> str:
        """Clean raw LLM text output into a single headline commit string."""
        lines = [line.strip() for line in text.splitlines() if line.strip()]
        if not lines:
            return ""

        first_line = lines[0]

        # Strip surrounding quotes or markdown backticks
        for char in ['"', "'", "`"]:
            if first_line.startswith(char) and first_line.endswith(char):
                first_line = first_line[1:-1].strip()

        # Remove leading prefix like "Commit message:" or "Suggested commit:"
        if ":" in first_line and not any(
            first_line.startswith(p)
            for p in ["feat", "fix", "chore", "docs", "refactor", "style", "test", "ci", "build"]
        ):
            parts = first_line.split(":", 1)
            if len(parts) > 1 and ("commit" in parts[0].lower() or "suggest" in parts[0].lower()):
                first_line = parts[1].strip()

        return first_line[:100]

    def _generate_fallback_commit_message(
        self,
        group_name: str,
        files: list[GitFileChange],
    ) -> str:
        """Deterministic heuristic fallback message generator."""
        group_lower = group_name.lower()
        scope = "project"

        if "auth" in group_lower or "sec" in group_lower:
            scope = "auth"
        elif "db" in group_lower or "model" in group_lower or "schema" in group_lower:
            scope = "db"
        elif "api" in group_lower or "route" in group_lower or "controller" in group_lower:
            scope = "api"
        elif "ui" in group_lower or "view" in group_lower or "component" in group_lower:
            scope = "ui"
        elif "doc" in group_lower or "readme" in group_lower:
            return f"docs({scope}): update documentation files"
        elif "test" in group_lower or "spec" in group_lower:
            return f"test({scope}): update test suite"
        elif "config" in group_lower or "build" in group_lower:
            return f"chore(config): update configuration files"

        statuses = {f.status for f in files}
        if "added" in statuses or "untracked" in statuses:
            return f"feat({scope}): add {group_name.lower()} changes"
        elif "deleted" in statuses:
            return f"chore({scope}): clean up {group_name.lower()} files"

        return f"chore({scope}): update {group_name.lower()} implementation"
