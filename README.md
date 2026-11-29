# RepoPilot

RepoPilot is a local Git automation workspace. Its web dashboard helps you discover and monitor repositories, inspect Git status, create commits, and manage preferences. A FastAPI service performs local Git operations and can integrate with Ollama for AI-generated commit messages and Telegram for approval prompts.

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

- [Bun](https://bun.sh/) 1.3 or later
- Node.js 18 or later
- Python 3.14 or later and [uv](https://docs.astral.sh/uv/) for the backend

Optional backend integrations require a reachable Ollama instance and Telegram bot credentials. See the [backend README](apps/backend/README.md) for details.

## Get started

Install JavaScript workspace dependencies from the repository root:

```bash
bun install
```

Install the backend's Python dependencies:

```bash
cd apps/backend
uv sync
cd ../..
```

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

The web app connects to the local backend without configuration. To override its endpoints, add `apps/web/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
NEXT_PUBLIC_WS_URL=ws://localhost:4000/ws
```

Configure backend integrations in `apps/backend/.env`. Refer to the [backend configuration guide](apps/backend/README.md#configuration) for all supported variables.

## Common commands

| Command | Description |
| --- | --- |
| `bun dev` | Run all workspace development tasks with Turbo. |
| `bun build` | Build all packages and applications. |
| `bun lint` | Lint all workspaces. |
| `bun check-types` | Run TypeScript checks across the workspace. |
| `bun format` | Format TypeScript and Markdown files with Prettier. |
| `bun --filter web dev` | Run only the Next.js app. |
| `bun --filter backend dev` | Run only the FastAPI service. |

Use Turbo filters to target another workspace when needed:

```bash
bunx turbo run lint --filter=web
bunx turbo run check-types --filter=@repo/ui
```

## Development notes

- Turbo caches build, lint, and type-check tasks; development tasks are persistent and not cached.
- The backend operates on local Git repositories accessible to its process. Register repositories with absolute paths.
- When the backend API is unavailable, the web app can display local demo state, but scanning and commit operations require the service.

## App documentation

- [Web app](apps/web/README.md)
- [Backend](apps/backend/README.md)
- [Shared ESLint configuration](packages/eslint-config/README.md)
