# cookbook-app-practice

> Monorepo по DDD + Clean Architecture: Nuxt ✨ + Fastify ⚡ + TypeScript domain.

## Project structure

```text
cookbook-app-practice/
├── packages/
│   ├── front/      # Nuxt — ports, API URL, certificates (mise.toml)
│   ├── back/       # Fastify — ports, PocketBase, certificates (mise.toml, .env.example)
│   └── domain/     # DDD domain (TypeScript) — skeleton, barrels task (mise.toml)
├── mise.toml       # shared tools and aggregate tasks
└── package.json    # root pnpm scripts
```

## Requirements

- [mise](https://mise.jdx.dev) — manages Node.js and pnpm versions (recommended): `curl https://mise.run | sh`
- Node.js ≥ 20.10 — installed automatically when mise is present
- pnpm ≥ 8 — all dependency management is done exclusively through pnpm
- mkcert (optional) — local HTTPS certificates

## Quick start

```bash
cd cookbook-app-practice
mise trust -a .   # trust mise configs (the generator has usually already done this)
mise install      # install tools (Node.js, pnpm)
pnpm install      # install dependencies
mise run dev      # run frontend and backend with the configured ports
```

## Usage

### Root pnpm scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Run the whole project (frontend + backend) |
| `pnpm dev:fe` | Run frontend only |
| `pnpm dev:be` | Run backend only |
| `pnpm build` | Build the whole project |
| `pnpm build:fe` | Build frontend |
| `pnpm build:be` | Build backend |
| `pnpm lint` | Lint the whole project |
| `pnpm test` | Run tests of the whole project |
| `pnpm typecheck` | Type-check the whole project |
| `pnpm coverage` | Run tests with coverage for the whole project |

### mise tasks

Aggregate tasks from the root mise.toml — run the project parts with their environment variables:

| Task | Description |
| --- | --- |
| `mise run dev` | Run the whole project (frontend + backend) |
| `mise run dev-fe` | Run frontend only |
| `mise run dev-be` | Run backend only |
| `mise run barrels` | Regenerate core barrel exports |
| `mise run build` | Build the whole project |
| `mise run build-fe` | Build frontend |
| `mise run build-be` | Build backend |
| `mise run lint` | Lint the whole project |
| `mise run test` | Run tests of the whole project |



Tasks of individual parts:

- `packages/front` — `mise run dev` (development), `mise run build` (build), `mise run preview` (production build preview)
- `packages/back` — `mise run dev`, `mise run build`, `mise run preview`
- `packages/back` — `migrate`/`seed` tasks are commented out in mise.toml; uncomment them after adding PocketBase migrations
- `packages/domain` — `mise run barrels` (regenerate barrel exports)

> Ports and environment variables are applied in mise tasks. A direct `pnpm dev` from the root runs the packages with default values.

Секреты PocketBase и других сервисов держите только в локальном `.env` (образец — `packages/back/.env.example`). Архитектурные решения описаны в `docs/adr/`.

## Environment configuration (mise)

Each part keeps its environment variables in its own mise.toml. Edit a value and restart the app. Actual values of this project:

**`packages/front/mise.toml`**

| Variable | Value | Description |
| --- | --- | --- |
| `DEV_PORT` | `3000` | Dev server port |
| `PROD_PORT` | `4000` | Production build port (preview task) |
| `HOST` | `0.0.0.0` | Listen host (0.0.0.0 — LAN access) |
| `SSL_PATH` | `../../.ssl` | Local certificates folder (SSL_CERT/SSL_KEY — paths to them) |
| `BACKEND_DEV_PORT` | `3001` | Backend port used by the frontend |
| `API_BASE_URL` | `http://localhost:3001` | Backend API base URL |
| `API_VERSION` | `v1` | API version (base URL suffix) |

**`packages/back/mise.toml`**

| Variable | Value | Description |
| --- | --- | --- |
| `DEV_PORT` | `3001` | Dev server port |
| `PROD_PORT` | `4001` | Production build port (preview task) |
| `HOST` | `0.0.0.0` | Listen host (0.0.0.0 — LAN access) |
| `SSL_PATH` | `../../.ssl` | Local certificates folder (SSL_CERT/SSL_KEY — paths to them) |
| `POCKETBASE_URL` | `http://127.0.0.1:8090` | PocketBase base URL |
| `POCKETBASE_SUPERUSER_EMAIL` | `admin@example.com` | PocketBase superuser email (override in `.env`) |
| `POCKETBASE_SUPERUSER_PASSWORD` | `change-me` | PocketBase superuser password (override in `.env`) |

## HTTPS (local certificates)

Certificates have been created (.ssl/cert.pem). To let colleagues open the local dev server without browser warnings, share the mkcert root certificate (rootCA.pem) with them.

## Troubleshooting

- `mise` warns about untrusted configs — run `mise trust -a .`
- Port is busy — change `DEV_PORT`/`PROD_PORT` in the mise.toml of the corresponding part.
- Backend cannot connect to PocketBase — check `POCKETBASE_URL` and `POCKETBASE_SUPERUSER_*` in `packages/back/mise.toml` or `packages/back/.env`, and that PocketBase is running.

