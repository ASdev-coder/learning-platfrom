# Learning platform

A monorepo for a learning platform: an API on NestJS + TypeORM (PostgreSQL) and a web app on React (Vite) + Tailwind + shadcn/ui. A student enrolls in courses, takes lessons, sees their progress and joins live sessions. An instructor sees reports for their own courses, an admin for all of them.

## Requirements

- Node.js 22 (version in `.nvmrc`, at least `>=22.13`)
- pnpm 9 via corepack: `corepack enable` (version pinned in `packageManager` in `package.json`)
- Docker with Docker Compose (for PostgreSQL 16)

## Getting started

```bash
corepack enable
cp apps/api/.env.example apps/api/.env   # once after cloning
pnpm i
pnpm db:up      # PostgreSQL in Docker, waits for the healthcheck
pnpm seed       # migration:run + deterministic test data
pnpm dev        # api on :3000, web on :5173
```

Open <http://localhost:5173> and sign in with one of the test accounts.

`apps/api/.env` is not committed. Without it the API does not start, because env is validated at startup, and the seed and migrations do not know `DATABASE_URL`. That is why it has to be copied from `.env.example`. The web app does not need a `.env`: by default the API is `http://localhost:3000`. To use another one, copy `apps/web/.env.example` to `apps/web/.env`.

### API environment variables

| Variable             | Purpose                                                                |
| -------------------- | ---------------------------------------------------------------------- |
| `DATABASE_URL`       | `postgresql://learn:learn@localhost:5433/learn`                        |
| `DATABASE_URL_TEST`  | database for e2e: `postgresql://learn:learn@localhost:5433/learn_test` |
| `JWT_SECRET`         | access token secret, at least 16 characters                            |
| `JWT_REFRESH_SECRET` | refresh token secret, at least 16 characters                           |
| `PORT`               | API port, `3000` by default                                            |
| `WEB_ORIGIN`         | allowed CORS origins, comma-separated, `http://localhost:5173`         |

### Ports

| Service    | Port   | Note                                                                       |
| ---------- | ------ | -------------------------------------------------------------------------- |
| API        | `3000` | no global prefix, `GET /health` is public                                  |
| Web        | `5173` | Vite dev server                                                            |
| PostgreSQL | `5433` | on the host; `5432` inside the container. Set another with `POSTGRES_PORT` |

PostgreSQL listens on `5433` on the host, not `5432`, so it does not clash with another local Postgres. If you change `POSTGRES_PORT`, update the port in `DATABASE_URL` and `DATABASE_URL_TEST` too. The container is called `edtech-postgres`, the Compose project `edtech`. The `learn_test` database for e2e is created by an init script in `docker/postgres/init`.

## Test accounts

Password for all: `Password123!`

| Role       | Email                   | Data                                                        | Start page    |
| ---------- | ----------------------- | ----------------------------------------------------------- | ------------- |
| student    | `student@learn.test`    | 3 enrollments: completed, partial, just started             | `/my-courses` |
| instructor | `instructor@learn.test` | 2 own courses with enrollments and live sessions, 1 `draft` | `/courses`    |
| admin      | `admin@learn.test`      | —                                                           | `/courses`    |

`pnpm seed` truncates the tables and recreates the same data, so you can run it at any time to reset the database.

`pnpm seed:large` (run after `pnpm seed`, ~10 s) adds the archived course "Data Engineering at Scale" with ~12,000 students, owned by `perf.instructor@learn.test` with the same password. Running it again recreates only this data.

`pnpm seed:activity` (run after `pnpm seed`, a few seconds) adds the published course "Product Analytics in Practice" with ~6,000 students and ~200,000 events (enrollments, completed lessons, attended live sessions), owned by `activity.instructor@learn.test` with the same password. Event times are relative to the moment it ran. Running it again recreates only this data.

`pnpm seed:live` (run after `pnpm seed`, ~3 s) adds the course "Full-Stack Cohort: Live Track" with 40 live sessions whose times are relative to the moment it ran: some are live right now, some start in a few minutes. Owner: `live.instructor@learn.test`, enrolled student: `live.student@learn.test`, same password. Running it again recreates only this data and refreshes the session times.

`pnpm seed:preview` (run after `pnpm seed`, a few seconds) adds the published course "Building Web APIs with TypeScript": 10 modules, 80 lessons with long Markdown content and code samples. Owned by `preview.instructor@learn.test` with the same password. Running it again recreates only this data.

## Scripts

All scripts run from the repository root.

| Script                    | What it does                                                    |
| ------------------------- | --------------------------------------------------------------- |
| `pnpm dev`                | api, web and `shared` in watch mode (turbo)                     |
| `pnpm build`              | builds all packages                                             |
| `pnpm lint`               | ESLint                                                          |
| `pnpm typecheck`          | `tsc --noEmit`                                                  |
| `pnpm test`               | API unit and e2e (needs a running database), Vitest for web     |
| `pnpm seed`               | `migration:run` and test data                                   |
| `pnpm seed:large`         | a large course on top of `pnpm seed` (~12,000 students)         |
| `pnpm seed:activity`      | a course with ~200,000 activity events on top of `pnpm seed`    |
| `pnpm seed:live`          | a course with a live session schedule relative to now           |
| `pnpm seed:preview`       | a course with 80 Markdown lessons on top of `pnpm seed`         |
| `pnpm db:up`              | starts PostgreSQL and waits for the healthcheck                 |
| `pnpm db:down`            | stops PostgreSQL (data stays in the `pgdata` volume)            |
| `pnpm migration:run`      | applies migrations                                              |
| `pnpm migration:generate` | generates a migration from the diff between entities and schema |
| `pnpm format`             | Prettier `--write`                                              |
| `pnpm format:check`       | Prettier `--check`                                              |

The repository ships without tests; the test stack is set up and ready: Jest for `apps/api` (unit `src/**/*.spec.ts`, e2e `test/**/*.e2e-spec.ts`), Vitest + MSW for `apps/web` (`src/**/*.test.{ts,tsx}`).

Before a commit `pnpm turbo run lint typecheck test build` must pass; CI runs the same command (`.github/workflows/ci.yml`). To wipe the database completely, run `docker compose down -v`.

## Repository layout

```
edtech/
├── apps/
│   ├── api/                # NestJS + TypeORM
│   │   ├── src/
│   │   │   ├── config/     # env validation
│   │   │   ├── common/     # guards, decorators, error filter
│   │   │   ├── database/   # data source, entities, migrations, seed
│   │   │   └── modules/    # auth, users, catalog, enrollments, learning, live-sessions, reports, health
│   │   └── test/           # e2e setup and fixtures (supertest, learn_test database)
│   └── web/                # React (Vite) + Tailwind + shadcn/ui
│       └── src/
│           ├── app/        # routing, providers, layout
│           ├── components/ # ui (shadcn) and shared states
│           ├── features/   # pages by domain
│           ├── lib/        # api-client, dates, env
│           ├── stores/     # Zustand: authStore, uiStore
│           └── test/       # MSW handlers and setup
├── packages/
│   ├── shared/             # contract: enums, DTOs, API_ROUTES, ACCESS, constants
│   ├── eslint-config/
│   └── tsconfig/           # base, nest, react-vite
├── docker/postgres/init/   # creates learn_test
├── docker-compose.yml      # PostgreSQL 16 (UTC)
├── turbo.json
└── pnpm-workspace.yaml
```
