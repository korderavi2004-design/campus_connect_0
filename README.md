# Campus Connect

Student community, deterministic roommate matching, verified housing discovery, 1-to-1 real-time chat, and moderation console.

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS (`src/`)
- **Backend:** Node.js, Express 4, Multer, `ws` WebSocket server, TypeScript (`server.ts`, `server/`)
- **Persistence:** JSON store (`.data/campus-connect-db.json`) + private uploads (`.private-uploads/`)

## Prerequisites
- Node.js 22+ (tested on Node v24)

## Installation & Setup
1. Install dependencies:
   - Using Bun: `bun install`
   - Or using npm: `npm install`
2. Copy environment template:
   - `cp .env.example .env` (set `JWT_SECRET` and `ID_HMAC_KEY` in production).

## Running Locally
- Development server (Express API + WebSocket + Vite middleware):
  `npm run dev`
- Health check:
  `GET http://localhost:3000/api/health`

## Testing
- Run unit & integration tests:
  `npm test`

## Documentation & Architecture
Persistent architecture, API, database, security, and decision docs live in [`docs/`](docs/CONTEXT.md):
- [`docs/CONTEXT.md`](docs/CONTEXT.md)
- [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md)
- [`docs/DATABASE.md`](docs/DATABASE.md)
- [`docs/SECURITY.md`](docs/SECURITY.md)
- [`docs/MEMORY.md`](docs/MEMORY.md)

## Project Structure
```text
server.ts                 # HTTP + WebSocket entry point
server/
  app.ts                  # Express app factory
  auth.ts                 # JWT, OTP HMAC, ID HMAC, auth/role/trust middlewares
  matching.ts             # Deterministic 0-100 roommate compatibility engine
  store.ts                # Seed dataset and persistence helpers
  config/                 # Environment config and structured JSON logger
  middlewares/            # Security headers/CORS, rate limit, upload, error handler
  services/               # OTP lifecycle service
  routes/                 # Modular REST API routers
  ws/                     # WebSocket hub and real-time message handler
src/                      # React frontend
tests/                    # Unit and integration tests
docs/                     # AI context and architecture docs
```
