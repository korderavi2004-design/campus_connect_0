# PROJECT MEMORY

## Current State
- **Backend status:** Standalone `backend/` package (`backend/package.json`, `backend/tsconfig.json`, `backend/src/`, `backend/tests/`) with `mongoose` MongoDB Atlas persistence (auto-seeds on empty DB; falls back to JSON store when `MONGODB_URI` is unset).
- **Current module:** All core MVP modules + MongoDB Atlas adapter complete in `backend/`.
- **Current phase:** Complete / verified.

## Completed
- Separated backend into standalone `backend/` folder with independent `package.json`, `tsconfig.json`, `.env.example`, `.gitignore`, `src/`, and `tests/`.
- Removed old monolithic root `server.ts`, `server/`, and `tests/` files; added Vite `/api` and `/ws` proxy + optional `VITE_API_BASE_URL` and `CORS_ORIGINS`.
- Modular layers: `backend/src/server.ts`, `backend/src/app.ts`, `backend/src/config/*`, `backend/src/middlewares/*`, `backend/src/repositories/store.ts`, `backend/src/services/*`, `backend/src/routes/*`, `backend/src/ws/wsServer.ts`.

## In Progress
- Verifying `backend/` install, build (`tsc`), tests, and live `dist/server.js` boot.

## Important Decisions
- Keep `/api/*` paths and `/ws?token=...` WebSocket protocol (`DEC-001`, `DEC-003`).
- Keep JSON store behind `backend/src/repositories/store.ts` for local MVP (`DEC-002`); single-tenant MVP (`DEC-004`).
- Use `node --import tsx --test` for tests (`DEC-005`), and `NodeNext` ESM compilation (`tsc` -> `backend/dist/server.js`) for Render/production compatibility.

## Important Constraints
- Frontend (`src/`) uses relative `/api/*` and `/ws` by default (proxied in dev) or `VITE_API_BASE_URL` when deployed separately.
- Private uploads stored in `.private-uploads/` outside static serving; admin access logged in `adminAuditLogs`.
- Never commit `.env`, `.data/`, or `.private-uploads/`.

## Known Issues
- None active.

## Next Actions
- Optional future upgrade: provision MongoDB Atlas (`MONGODB_URI`) and `mongoose` repository adapter when moving beyond single-node JSON persistence.

## Important Files
- `backend/package.json` — Standalone backend dependencies and `dev`/`build`/`start`/`test` scripts.
- `backend/src/server.ts` — HTTP + WebSocket entry point.
- `backend/src/app.ts` — Express app factory (`createApp`).
- `backend/src/middlewares/auth.ts` — JWT, OTP HMAC, ID HMAC, auth/role/trust middlewares.
- `backend/src/repositories/store.ts` — Seed dataset & `.data/campus-connect-db.json` persistence.
- `backend/src/services/matchingService.ts` — Deterministic 0–100 roommate compatibility engine.
- `backend/src/ws/wsServer.ts` — JWT-authenticated WebSocket hub & `message:send` handler.
