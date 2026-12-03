# RepoPilot Web

The RepoPilot web app is a local dashboard for registered Git repositories. It reads repository status and Git history from the FastAPI backend and provides commit actions, scan controls, and saved preferences in a Next.js interface.

## Stack

- Next.js 16 with React 19 and TypeScript
- Tailwind CSS 4 for styling
- Zustand for client-side state
- Framer Motion and Lucide for motion and icons

## Prerequisites

- [Bun](https://bun.sh/) 1.3.14
- Node.js 20.9 or later (required by Next.js 16)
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

### Access from a phone on your Wi-Fi

Open the computer's LAN IP in the phone browser, for example `http://192.168.1.20:3000`; do not use the phone's IP or `localhost`. Add that hostname without a scheme or port to `allowedDevOrigins` in `next.config.js`. Browser API requests use the same-origin `/api` path and Next.js proxies them to the backend at `http://127.0.0.1:4000`, so the backend can stay bound to loopback. Avoid setting `NEXT_PUBLIC_API_URL` for phone access unless that API URL is reachable from the phone.

The web development server must be reachable from the phone, and your firewall must allow its port (3000 by default). The API backend does not need to be exposed to the LAN.

## Configuration

Browser API requests use the same-origin `/api` path by default, which Next.js proxies to the backend. Create `apps/web/.env.local` only when you need to override the browser API URL:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

| Variable              | Default | Purpose                                                                           |
| --------------------- | ------- | --------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | `/api`  | Optional browser API override; use only for an endpoint reachable from the phone. |

If the REST API is unavailable, some repository and activity views initialize with local demo state. Commit history, repository registration, settings persistence, scans, and Git commit actions require a running backend.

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

| Route                | Description                                                                                                                                                                              |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/dashboard`         | Repository summary, attention indicators, client-side activity, and manual or hourly scans of registered repositories.                                                                   |
| `/repositories`      | Search registered repositories, switch between grid and table views, inspect status, and create local commits.                                                                           |
| `/repositories/[id]` | Inspect repository status and recent local Git commits.                                                                                                                                  |
| `/commits`           | View each repository's latest pushed commit and a graph of commits reachable from all local remote-tracking branches. The graph updates after those refs are refreshed with `git fetch`. |
| `/branches`          | View the active branch and ahead/behind counts currently available in app state.                                                                                                         |
| `/activity`          | View client-side activity entries; this is not a server-persisted audit log.                                                                                                             |
| `/integrations`      | View static GitHub, GitLab, Bitbucket, and Azure DevOps cards. Provider authentication and connect/disconnect actions are not implemented.                                               |
| `/settings`          | Load and save preference values through the backend settings API. Some preferences are not yet connected to runtime behavior.                                                            |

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

## Current limitations

- The integrations screen is a presentation-only view; it does not connect provider accounts.
- The WebSocket client hook is not currently used by the app, and the backend does not expose a WebSocket route.
- Settings values are persisted, but the backend scheduler still uses `SCAN_INTERVAL_HOURS`; the UI's sync interval, auto-commit, and other preference toggles do not currently control backend behavior.
- The repository scan API scans already registered repositories. It does not discover repositories from the directory path entered in the web scan dialog.
