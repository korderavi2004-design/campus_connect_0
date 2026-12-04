# Deployment — Campus Connect

## Environment Variables
See `.env.example`:
- `PORT` (default `3000`)
- `NODE_ENV` (`development` | `production`)
- `JWT_SECRET` (required in production, >= 32 chars)
- `ID_HMAC_KEY` (required in production, >= 32 chars)
- `GEMINI_API_KEY` (optional, for AI Studio capabilities)
- `APP_URL` (public base URL)

## Commands
- Install: `npm install`
- Development (Express + Vite HMR): `npm run dev`
- Typecheck: `npm run lint`
- Build frontend: `npm run build`
- Tests: `npm test`
- Production start: `npm start`

## Health Check & Logging
- `GET /api/health` returns `{ success: true, status: "ok", timestamp }`.
- Structured JSON logs via `server/config/logger.ts` (never logs OTPs, JWTs, or raw ID numbers).
- `.data/` and `.private-uploads/` are gitignored and must be backed up or replaced by MongoDB Atlas + private object storage in multi-instance production.
