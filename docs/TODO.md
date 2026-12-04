# TODO — Campus Connect

- [x] Inspect PRD, architecture diagram, frontend, and existing server
- [x] Create `/docs` AI context system (including `MEMORY.md`)
- [x] Modularize `server.ts` into `config`, `middlewares`, `services`, `routes`, `ws`, and `app.ts`
- [x] Implement query filtering (`GET /api/listings`), chat pagination (`GET /api/conversations/:id/messages`), owner draft/enquiry authorization, admin listing suspension, and audited private file stream (`GET /api/admin/documents/:id/file`)
- [x] Enforce production secret validation (`JWT_SECRET`, `ID_HMAC_KEY`), update `.env.example` and `README.md`
- [x] Add unit & integration tests (`tests/unit/`, `tests/integration/`) — 15/15 passing
- [x] Verify `npm run lint`, `npm run build`, `npm test`, and live `server.ts` boot
- [x] Wire MongoDB Atlas + Mongoose adapter (`backend/src/models/collections.ts`, `backend/src/config/database.ts`, automatic fallback to JSON store when `MONGODB_URI` is unset)
