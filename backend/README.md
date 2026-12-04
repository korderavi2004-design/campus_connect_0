# Campus Connect Backend

Standalone Node.js + Express + WebSocket (`ws`) TypeScript backend for Campus Connect.

## Scripts
- `npm run dev` — Run with `tsx` (`src/server.ts`)
- `npm run build` — Compile TypeScript to `dist/`
- `npm start` — Run compiled production server (`node dist/server.js`)
- `npm run lint` — Typecheck (`tsc --noEmit`)
- `npm test` — Run unit & integration tests

## Environment Variables
Copy `.env.example` to `.env`:
- `PORT` (default `3000`)
- `NODE_ENV` (`development` | `production`)
- `CORS_ORIGINS` (comma-separated allowed frontend URLs)
- `JWT_SECRET` (required in production, >= 16 chars)
- `ID_HMAC_KEY` (required in production, >= 16 chars)
