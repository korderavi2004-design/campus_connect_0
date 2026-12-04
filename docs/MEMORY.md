# PROJECT MEMORY

## Current State
- **Backend status:** Production-ready modular Express + `ws` backend verified end-to-end (`tsc --noEmit`, `vite build`, `npm test` 15/15 passing, and live `server.ts` HTTP boot verified).
- **Current module:** All core MVP modules complete.
- **Current phase:** Complete / verified.

## Completed
- `/docs/` AI context system (15 files including `MEMORY.md`).
- Modular layers: `server.ts`, `server/app.ts`, `server/auth.ts`, `server/matching.ts`, `server/store.ts`, `server/config/*`, `server/middlewares/*`, `server/services/otpService.ts`, `server/routes/*`, `server/ws/wsServer.ts`.
- All PRD & frontend endpoints: Auth/OTP, Profile, Verification (private upload + magic bytes + Gov ID HMAC + college email OTP + admin file stream), Matching/Requests, Chat/WS + pagination + Blocks/Reports/Auto-suspend, Housing/Owner/Enquiries/Reviews, Notifications, Admin Console + immutable audit logs.
- Security & environment: Production `JWT_SECRET` / `ID_HMAC_KEY` guard, `.env.example`, `README.md`, rate limits, security headers.
- Tests: 15/15 passing across `tests/unit/auth.test.ts`, `tests/unit/matching.test.ts`, and `tests/integration/api.test.ts`.

## In Progress
- None.

## Important Decisions
- Keep `/api/*` paths and `/ws?token=...` WebSocket protocol for 100% frontend compatibility (`DEC-001`, `DEC-003`).
- Keep JSON store behind `server/store.ts` for local MVP (`DEC-002`); single-tenant MVP (`DEC-004`).
- Use `node --import tsx --test` for tests (`DEC-005`).

## Important Constraints
- Frontend (`src/`) expects `/api/*` endpoints and `{ success: false, error: { code, message, details } }`.
- Private uploads stored in `.private-uploads/` outside static serving; admin access is logged in `adminAuditLogs`.
- Never commit `.env`, `.data/`, or `.private-uploads/`.

## Known Issues
- None active (`@rolldown/binding-win32-x64-msvc` and `@typescript/typescript-win32-x64` installed locally via `--no-save` for Windows npm environments).

## Next Actions
- Optional future upgrade: provision MongoDB Atlas (`MONGODB_URI`) and `mongoose` repository adapter when moving beyond single-node JSON persistence.

## Important Files
- `server.ts` — HTTP + WebSocket entry point.
- `server/app.ts` — Express app factory (`createApp`).
- `server/auth.ts` — JWT, OTP HMAC, ID HMAC, auth/role/trust middlewares.
- `server/matching.ts` — Deterministic 0–100 roommate compatibility engine.
- `server/store.ts` — Seed dataset & `.data/campus-connect-db.json` persistence.
- `server/ws/wsServer.ts` — JWT-authenticated WebSocket hub & `message:send` handler.
- `server/routes/*` — Modular REST API routers.
