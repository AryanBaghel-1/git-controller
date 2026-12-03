# RepoPilot Backend

FastAPI backend for RepoPilot. It inspects registered local repositories, runs scheduled change scans, groups changed files, generates commit suggestions with Ollama, and can send Telegram approval prompts. Repositories must be accessible to the backend process.

## Tech Stack

- FastAPI and Uvicorn
- GitPython for local repository inspection and commits
- Ollama for local AI commit message generation
- python-telegram-bot for approval notifications
- APScheduler for periodic repository scans
- Pydantic settings loaded from `.env`

## Requirements

- Python 3.14 or newer
- `uv`
- Ollama running locally or reachable over HTTP for AI-powered scanning and suggestions
- A Telegram bot token and chat ID to enable Telegram notifications and approval actions

## Setup

Install dependencies and create the backend environment:

```bash
cd apps/backend
uv sync
cp .env.example .env
```

Edit `apps/backend/.env` to configure optional integrations. Ollama defaults to a local server; Telegram is disabled when its credentials are empty.

```env
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen3:8b
SCAN_INTERVAL_HOURS=1
```

## Running Locally

From the repository root:

```bash
bun --filter backend dev
```

Or from `apps/backend`:

```bash
uv run uvicorn app.main:app --host 127.0.0.1 --port 4000 --reload
```

For phone access through the Next.js development server, the backend can remain bound to `127.0.0.1`; Next.js proxies browser `/api` requests to it. Only use `bun --filter backend dev:lan` when direct LAN access to the API is specifically required. It binds the API to all interfaces and must not be used on an untrusted network or exposed to the public internet.

The API is available at `http://127.0.0.1:4000`.

Interactive API docs are available at:

- `http://127.0.0.1:4000/docs`
- `http://127.0.0.1:4000/redoc`

## Configuration

Settings are loaded from `apps/backend/.env` and a repository-root `.env`. Data files default to paths under `apps/backend/`.

| Variable              | Default                               | Description                                                     |
| --------------------- | ------------------------------------- | --------------------------------------------------------------- |
| `TELEGRAM_BOT_TOKEN`  | empty                                 | Telegram bot token used for notifications and approval actions. |
| `TELEGRAM_CHAT_ID`    | empty                                 | Telegram chat ID that receives commit approval prompts.         |
| `WEB_ORIGIN`          | `http://localhost:3000`               | Exact web app origin allowed to call the API through CORS.      |
| `OLLAMA_URL`          | `http://localhost:11434`              | Base URL for the Ollama server.                                 |
| `OLLAMA_MODEL`        | `qwen3:8b`                            | Ollama model used for commit message generation.                |
| `SCAN_INTERVAL_HOURS` | `1`                                   | Background scan interval in hours.                              |
| `REPOS_FILE`          | `apps/backend/repos.json`             | JSON file containing registered repositories.                   |
| `LOG_DIR`             | `apps/backend/logs`                   | Directory for backend logs.                                     |
| `PENDING_STATE_FILE`  | `apps/backend/pending_approvals.json` | Pending Telegram approval state.                                |
| `SETTINGS_FILE`       | `apps/backend/settings.json`          | Persisted web app settings.                                     |

## API Routes

All mounted routes are prefixed with `/api`.

| Method   | Route                                                 | Description                                                                                                                                                     |
| -------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/health`                                         | Check Ollama, Telegram configuration, repository count, and scan interval.                                                                                      |
| `GET`    | `/api/repos`                                          | List registered repositories with live Git status.                                                                                                              |
| `POST`   | `/api/repos`                                          | Register a local Git repository. Body: `{ "path": "/absolute/path" }`.                                                                                          |
| `DELETE` | `/api/repos`                                          | Remove a repository by path or ID. Body: `{ "path": "/absolute/path-or-id" }`.                                                                                  |
| `POST`   | `/api/repos/scan`                                     | Scan already registered repositories for changes; this does not discover or register directory contents.                                                        |
| `GET`    | `/api/settings/`                                      | Load saved web preferences.                                                                                                                                     |
| `PUT`    | `/api/settings/`                                      | Persist web preferences.                                                                                                                                        |
| `POST`   | `/api/telegram/test`                                  | Send a Telegram test message. Optional body: `{ "message": "Hello" }`.                                                                                          |
| `GET`    | `/api/repositories/{repo_id}/files`                   | Return changed files for a repository.                                                                                                                          |
| `GET`    | `/api/repositories/{repo_id}/commits`                 | List recent commits. Optional query parameters: `limit` (default 25, max 100), `pushed_only`, `all_branches`, and `all_commits`.                                |
| `GET`    | `/api/repositories/session-commits`                   | List commits created through the commit API in the current backend process. Optional `pushed_only=true` filters to commits reachable from remote-tracking refs. |
| `POST`   | `/api/repositories/{repo_id}/generate-commit-message` | Generate a message from the repository's current diff.                                                                                                          |
| `POST`   | `/api/repositories/{repo_id}/commit`                  | Create a local commit. Body: `{ "message": "feat: add thing", "stageAll": true }`. This endpoint does not push.                                                 |

For all pushed history across remote-tracking branches, request `/api/repositories/{repo_id}/commits?pushed_only=true&all_branches=true&all_commits=true`. The history reflects local remote-tracking refs; run `git fetch` in the repository to refresh them. Without `all_branches=true`, pushed-only history uses the active branch's upstream.

## Repository State

Registered repositories are stored in `repos.json`. Add them with `POST /api/repos` using an absolute path, or maintain the JSON file directly. Each repository ID is derived from the resolved absolute path, so moving a repository changes its ID.

The backend only works with local repositories readable by its process. Set each repository's `path` to the absolute path on the machine running the backend, for example `/home/your-user/projects/my-repo`.

Keep `repos.json` valid JSON: JSON does not support `//` or `/* */` comments. Saved settings and pending approval state are stored separately in `settings.json` and `pending_approvals.json`.

## Startup Behavior

When the FastAPI app starts, it:

1. Configures backend logging.
2. Starts Telegram polling when credentials are configured; otherwise Telegram is disabled.
3. Starts the background repository scheduler and an immediate scan.

The scheduler scans registered repositories according to `SCAN_INTERVAL_HOURS`. Changed files are grouped and sent for approval when Telegram is configured. Approving a Telegram request creates and pushes a commit; the REST commit endpoint creates a local commit only. The session-commits list is in memory and resets when the backend restarts.

## Notes

- Ollama must be running for AI generation and scanner grouping; non-AI repository listing and Git operations use GitPython.
- Telegram routes and approval workflows require both `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`.
- The settings router is mounted at `/api/settings/`. Its values are persisted, but the web preference for sync interval does not override `SCAN_INTERVAL_HOURS` yet.
- The backend currently exposes REST routes only; the web app's WebSocket hook has no corresponding backend route.
