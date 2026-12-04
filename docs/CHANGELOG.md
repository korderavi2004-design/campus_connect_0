# Changelog — Campus Connect

## [2026-12-04]
### Added
- Created `/docs` AI context system (15 files including `MEMORY.md`).
- Modularized monolithic `server.ts` into `server/config/`, `server/middlewares/`, `server/services/`, `server/routes/`, `server/ws/`, and `server/app.ts`.
- Added unit and integration test suite under `tests/` covering PRD Section 10 acceptance criteria, WebSocket delivery, housing workflows, and centralized error handling (15/15 passing).
- Added query filtering on `GET /api/listings`, chat message pagination (`GET /api/conversations/:id/messages`), audited private document streaming (`GET /api/admin/documents/:id/file`), listing suspension (`suspend`), and owner enquiry ownership check.
- Updated `.env.example` and `README.md`; enforced production `JWT_SECRET` and `ID_HMAC_KEY` startup checks.

### Changed
- Kept `server.ts` as a thin bootstrap entry point preserving all `/api/*` and `/ws` contracts.
