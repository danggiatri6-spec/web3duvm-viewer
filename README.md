# web3duvm-viewer

Standalone React + TypeScript + Three.js viewer for the WORLD platform.

## Local development

```bash
pnpm install
pnpm dev
```

Set `VITE_API_BASE_URL` to the API origin to load public worlds from
`GET /api/v1/worlds?visibility=public`. Without it, the viewer uses a small
local preview catalogue.

## Build

```bash
pnpm typecheck
pnpm build
```

## Frontend development guide

See [docs/FRONTEND_DEVELOPMENT.md](docs/FRONTEND_DEVELOPMENT.md) for architecture, API integration, 3D runtime standards, security boundaries, testing, and the development roadmap.

## Scope

This repository owns the public-facing discovery experience and 3D viewer:
world discovery, world detail, immersive preview, and the Three.js rendering
entry point. Platform APIs, creator administration, moderation, commerce, and
identity services remain in `web3duvw`.

World-specific asset streaming is intentionally not represented as complete
until the API contract and secure asset delivery flow are connected.
