# RepoPilot

RepoPilot is a local Git automation workspace. The Next.js dashboard displays registered repositories, Git status, commits, and preferences. A FastAPI service inspects local repositories, runs scheduled change scans, and can use Ollama to generate commit suggestions and Telegram to request approvals.

This repository is a [Turborepo](https://turbo.build/repo) monorepo managed with Bun workspaces.

## Workspace layout

```text
apps/
├── backend/                 # FastAPI service for Git, AI, and Telegram workflows
└── web/                     # Next.js dashboard
packages/
├── eslint-config/           # Shared ESLint configurations
├── typescript-config/       # Shared TypeScript configurations
└── ui/                      # Shared React UI components
```

## Prerequisites

- [Bun](https://bun.sh/) 1.3.14
- Node.js 20.9 or later (required by Next.js 16)
- Python 3.14 or later and [uv](https://docs.astral.sh/uv/) for the backend

Ollama and Telegram are optional. Ollama is used for AI-generated commit suggestions; Telegram credentials enable approval notifications and actions. See the [backend README](apps/backend/README.md) for details.

## Get started

Install JavaScript workspace dependencies from the repository root:

```bash
bun install
```

Install the backend's Python dependencies:

```bash
(cd apps/backend && uv sync)
```

For Telegram, copy `apps/backend/.env.example` to `apps/backend/.env` and add your bot token and chat ID. Configure Ollama there if it is not available at the default local URL.

Start both applications through Turbo:

```bash
bun dev
```

Or start each service independently:

```bash
bun --filter web dev
bun --filter backend dev
```

The web dashboard runs on [http://localhost:3000](http://localhost:3000), and the backend API runs on `http://localhost:4000` by default.

## Configuration

The web app uses the local backend by default. To override the REST API endpoint, add `apps/web/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

Configure backend integrations and data-file locations in `apps/backend/.env`. Refer to the [backend configuration guide](apps/backend/README.md#configuration) for supported variables.

## Common commands

| Command                    | Description                                                    |
| -------------------------- | -------------------------------------------------------------- |
| `bun dev`                  | Run all workspace development tasks with Turbo.                |
| `bun build`                | Run available Turbo build tasks for packages and applications. |
| `bun lint`                 | Lint all workspaces.                                           |
| `bun check-types`          | Run TypeScript checks across the workspace.                    |
| `bun format`               | Format TypeScript and Markdown files with Prettier.            |
| `bun --filter web dev`     | Run only the Next.js app.                                      |
| `bun --filter backend dev` | Run only the FastAPI service.                                  |

Use Turbo filters to target another workspace when needed:

```bash
bunx turbo run lint --filter=web
bunx turbo run check-types --filter=@repo/ui
```

## Development notes

- Turbo caches build, lint, and type-check tasks; development tasks are persistent and not cached.
- Register repositories with absolute paths that the backend process can access. Repository paths are local to the machine running the backend.
- The Commits page reads pushed history from local remote-tracking refs. Run `git fetch` in a repository to refresh those refs.
- The `/api/repos/scan` operation scans registered repositories; it does not discover and register arbitrary directories.
- Some frontend areas remain demo or presentation-only: integration cards are not connected to provider accounts, the activity feed is client-side state, and the WebSocket hook has no backend endpoint yet.
- Settings are saved through the backend, but options such as the UI sync interval and auto-commit preference are not yet wired to backend scheduling or commit behavior. The scheduler interval is configured with `SCAN_INTERVAL_HOURS`.

## App documentation

- [Web app](apps/web/README.md)
- [Backend](apps/backend/README.md)
- [Shared ESLint configuration](packages/eslint-config/README.md)
