# Campus Connect

Student community, deterministic roommate matching, verified housing discovery, 1-to-1 real-time chat, and moderation console.

## Project Structure
```text
backend/                  # Standalone Node.js + Express + WebSocket backend
  src/                    # TypeScript source (config, middlewares, routes, services, repositories, ws)
  tests/                  # Unit and integration tests
  package.json            # Backend dependencies & scripts (dev, build, start, lint, test)
src/                      # React 19 + Vite + Tailwind frontend
docs/                     # AI context, architecture, API contract, security & decision docs
```

## Running Locally
1. **Backend** (port `3000`):
   ```bash
   cd backend
   npm install
   npm run dev
   ```
2. **Frontend** (port `5173`, proxies `/api` and `/ws` to `http://localhost:3000`):
   ```bash
   npm install
   npm run dev
   ```

## Production Build & Start
- **Backend (`backend/`):**
  - Build: `npm run build` (`tsc` -> `backend/dist/`)
  - Start: `npm start` (`node dist/server.js`)
  - Required production env vars: `NODE_ENV=production`, `JWT_SECRET` (16+ chars), `ID_HMAC_KEY` (16+ chars), `CORS_ORIGINS` (if frontend is on a separate domain).
- **Frontend (root):**
  - Build: `npm run build` (`vite build` -> `dist/`)
  - Optional env var if backend is hosted separately: `VITE_API_BASE_URL=https://your-backend-url`

## Testing
- Run backend tests: `npm test` (from root or `backend/`)
