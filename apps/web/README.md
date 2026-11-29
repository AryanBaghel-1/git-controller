# RepoPilot Web

The RepoPilot web app is a local dashboard for monitoring and managing Git repositories. It provides repository discovery, status and branch visibility, commit creation, activity history, and local preferences in a responsive Next.js interface.

## Stack

- Next.js 16 with React 19 and TypeScript
- Tailwind CSS 4 for styling
- Zustand for client-side state
- Framer Motion and Lucide for motion and icons

## Prerequisites

- [Bun](https://bun.sh/) 1.3 or later
- Node.js 18 or later (required by the workspace)
- The RepoPilot backend running locally for live repository data and Git actions

## Run locally

From the repository root, install workspace dependencies and start the web app:

```bash
bun install
bun --filter web dev
```

Open [http://localhost:3000](http://localhost:3000). The root route redirects to `/dashboard`.

To run the web app with the backend, use a second terminal:

```bash
bun --filter backend dev
```

The backend listens on `http://localhost:4000` by default. See the [backend README](../backend/README.md) for its setup and optional AI and Telegram configuration.

## Configuration

Create `apps/web/.env.local` only when using non-default endpoints:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
NEXT_PUBLIC_WS_URL=ws://localhost:4000/ws
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000/api` | Base URL for the backend REST API. |
| `NEXT_PUBLIC_WS_URL` | `ws://localhost:4000/ws` | WebSocket endpoint for backend events. |

If the REST API is unavailable, repository views fall back to the app's local demo state. Actions that require the backend—such as scanning a directory or creating a Git commit—need a running backend.

## Available scripts

Run these from `apps/web`, or prefix them with `bun --filter web` from the repository root.

```bash
bun dev          # Start Next.js on port 3000
bun run build    # Create a production build
bun start        # Serve the production build
bun run lint     # Run ESLint with zero warnings allowed
bun run check-types # Generate Next.js types and type-check
```

## Features and routes

| Route | Description |
| --- | --- |
| `/dashboard` | Repository summary, attention indicators, recent activity, and manual or hourly sync. |
| `/repositories` | Search repositories, switch between grid and table views, scan a local directory, and commit staged changes. |
| `/repositories/[id]` | Inspect a repository's details. |
| `/commits` | Browse commit activity. |
| `/branches` | View active branches and ahead/behind status across repositories. |
| `/activity` | Review recent repository events. |
| `/integrations` | View supported Git hosting-provider connection options. |
| `/settings` | Configure scan location, commit preferences, sync frequency, and UI preferences. |

## Project structure

```text
src/
├── app/          # App Router pages and global styles
├── components/   # Layout and repository UI components
├── hooks/        # API, scanning, settings, and WebSocket hooks
├── lib/          # API client and shared utilities
├── store/        # Zustand client state
└── types/        # API, Git, and settings types
```

## Quality checks

Before opening a change, run:

```bash
bun --filter web lint
bun --filter web check-types
bun --filter web build
```
