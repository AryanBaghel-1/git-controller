# RepoPilot Backend

FastAPI backend for RepoPilot, a local Git automation assistant that scans registered repositories, groups changes, generates AI commit suggestions with Ollama, and sends Telegram approval prompts.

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
- Ollama running locally or reachable over HTTP
- A Telegram bot token and chat ID if Telegram approvals are enabled

## Setup

Install dependencies from the backend directory:

```bash
cd apps/backend
uv sync
```

Create a local environment file:

```bash
cp .env.example .env
```

If `.env.example` does not exist yet, create `.env` with the values you need:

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

The API is available at `http://127.0.0.1:4000`.

Interactive API docs are available at:

- `http://127.0.0.1:4000/docs`
- `http://127.0.0.1:4000/redoc`

## Configuration

The backend reads configuration from `apps/backend/.env` first, then from a root `.env`.

| Variable              | Default                               | Description                                                     |
| --------------------- | ------------------------------------- | --------------------------------------------------------------- |
| `TELEGRAM_BOT_TOKEN`  | empty                                 | Telegram bot token used for notifications and approval actions. |
| `TELEGRAM_CHAT_ID`    | empty                                 | Telegram chat ID that receives commit approval prompts.         |
| `OLLAMA_URL`          | `http://localhost:11434`              | Base URL for the Ollama server.                                 |
| `OLLAMA_MODEL`        | `qwen3:8b`                            | Ollama model used for commit message generation.                |
| `SCAN_INTERVAL_HOURS` | `1`                                   | Background scan interval in hours.                              |
| `REPOS_FILE`          | `apps/backend/repos.json`             | JSON file containing registered repositories.                   |
| `LOG_DIR`             | `apps/backend/logs`                   | Directory for backend logs.                                     |
| `PENDING_STATE_FILE`  | `apps/backend/pending_approvals.json` | Pending Telegram approval state.                                |
| `SETTINGS_FILE`       | `apps/backend/settings.json`          | Persisted web app settings.                                     |

## API Routes

All mounted routes are prefixed with `/api`.

| Method   | Route                                                 | Description                                                                    |
| -------- | ----------------------------------------------------- | ------------------------------------------------------------------------------ |
| `GET`    | `/api/health`                                         | Check Ollama, Telegram configuration, repository count, and scan interval.     |
| `GET`    | `/api/repos`                                          | List registered repositories with live Git status.                             |
| `POST`   | `/api/repos`                                          | Register a local Git repository. Body: `{ "path": "/absolute/path" }`.         |
| `DELETE` | `/api/repos`                                          | Remove a repository by path or ID. Body: `{ "path": "/absolute/path-or-id" }`. |
| `POST`   | `/api/repos/scan`                                     | Trigger an immediate scan across registered repositories.                      |
| `POST`   | `/api/telegram/test`                                  | Send a Telegram test message. Optional body: `{ "message": "Hello" }`.         |
| `GET`    | `/api/repositories/{repo_id}/files`                   | Return changed files for a repository.                                         |
| `GET`    | `/api/repositories/{repo_id}/commits?limit=25`        | Return recent commits for a repository.                                        |
| `POST`   | `/api/repositories/{repo_id}/generate-commit-message` | Generate a commit message from the current diff.                               |
| `POST`   | `/api/repositories/{repo_id}/commit`                  | Create a commit. Body: `{ "message": "feat: add thing", "stageAll": true }`.   |

## Repository State

Registered repositories are stored in `repos.json`. Each repository ID is derived from the absolute repository path, so moving a repository changes its ID.

The backend only works with local repositories that are readable by the process. Set each repository's `path` to the absolute path on your machine, for example `/home/your-user/projects/my-repo`.

Keep `repos.json` valid JSON: JSON does not support `//` or `/* */` comments.

## Startup Behavior

When the FastAPI app starts, it:

1. Configures backend logging.
2. Starts the Telegram bot action handler if Telegram is configured.
3. Starts the background repository scheduler.
4. Runs an immediate initial scan after the scheduler starts.

The scheduler continues scanning registered repositories according to `SCAN_INTERVAL_HOURS`.

## Notes

- Ollama must be running before AI commit message generation can succeed.
- Telegram routes require both `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`.
- The settings API exists in `app/api/settings.py`, but it is not currently mounted in `app/main.py`.
