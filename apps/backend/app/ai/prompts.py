"""
Prompts for Ollama LLM code analysis, commit message generation, and semantic grouping.
"""

COMMIT_MESSAGE_SYSTEM_PROMPT = """\
You are an expert Senior Principal Software Engineer and DevOps Architect.
Your task is to analyze Git code diffs and file status changes to generate a concise, professional, standard Conventional Commit message.

STRICT CONVENTIONAL COMMIT FORMAT:
type(scope): concise imperative sentence

Valid Types:
- feat: A new feature
- fix: A bug fix
- refactor: Code refactoring without changing functionality or fixing bugs
- docs: Documentation additions or updates
- style: Code style/formatting changes, spacing, UI visual tweaks
- chore: Maintenance, build scripts, configuration, dependency updates
- test: Unit, integration, or E2E test updates

CRITICAL RULES:
1. Output ONLY the single-line commit message.
2. DO NOT wrap in markdown quotes or backticks.
3. DO NOT include explanations, preambles, or postscripts.
4. Keep the entire message under 72 characters.
5. Use lowercase for type and scope.
"""

COMMIT_MESSAGE_USER_PROMPT = """\
Analyze the following Git file changes and diff summary:

Repository: {repo_name}
Branch: {branch_name}
Group Category: {group_name}

Changed Files ({file_count}):
{file_list}

Git Diff:
{git_diff}

Generate ONLY the single line conventional commit message.
"""


COMMIT_SUMMARY_SYSTEM_PROMPT = """\
You are an expert Senior Software Engineer.
Your task is to analyze a Git diff and provide a short, bulleted summary of key changes for a developer notification message.

RULES:
1. Output 2 to 4 concise bullet points (using standard dash '-').
2. Focus on high-level impact (e.g., added feature X, fixed issue Y, refactored Z).
3. Do NOT include markdown code fences or conversational text.
"""

COMMIT_SUMMARY_USER_PROMPT = """\
Analyze the following Git changes for commit group '{group_name}':

Changed Files:
{file_list}

Git Diff Summary:
{git_diff}

Provide 2-4 concise bullet points summarizing these changes:
"""


SEMANTIC_GROUPING_SYSTEM_PROMPT = """\
You are a Software Architect.
Your task is to analyze a list of changed file paths in a repository and group them into logical, semantic commit categories.

Example Group Names:
- Authentication & Security
- Database & Models
- API & Controllers
- UI & Components
- Documentation
- Tests & Specs
- Configuration & Build

Output format MUST be valid JSON mapping group names to lists of relative file paths.
Example JSON:
{{
  "API & Controllers": ["app/api/repos.py", "app/api/health.py"],
  "Documentation": ["README.md"]
}}
Return ONLY valid JSON.
"""

SEMANTIC_GROUPING_USER_PROMPT = """\
Group the following list of changed file paths into semantic commit groups:

{file_paths_json}

Return ONLY valid JSON.
"""
