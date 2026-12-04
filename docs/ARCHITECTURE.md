# Architecture — Campus Connect

## High-Level Component View

```text
Browser (React 19 + TypeScript + Vite + Tailwind)
   │
   ├── HTTP/REST (/api/*) ──► Express App (server/app.ts)
   │                             │
   │                             ▼
   │                       Security & Rate-Limit Middlewares
   │                             │
   │                             ▼
   │                       JWT Auth & Role/Trust Middlewares
   │                             │
   │                             ▼
   │                       Routes (server/routes/*)
   │                             │
   │                             ▼
   │                       Controllers (server/controllers/*)
   │                             │
   │                             ▼
   │                       Services (server/services/*)
   │                             │
   │                             ▼
   │                       Repositories / Store (server/repositories/*)
   │                             │
   │                             ▼
   │                       JSON Store (.data/) + Private Uploads (.private-uploads/)
   │
   └── WebSocket (/ws?token=...) ──► WS Server (server/ws/wsServer.ts)
                                        │
                                        ├── JWT + sessionVersion + accountStatus check
                                        └── Membership + Block + Idempotency checks
```

## Module Boundaries

- `server.ts`: Process entry point; creates HTTP server, attaches Express app, attaches WebSocket server, and starts listening.
- `server/config/`: Environment configuration (`env.ts`) and structured logger (`logger.ts`).
- `server/middlewares/`: JWT authentication, RBAC (`requireRole`), trust-level gate (`requireTrust`), security headers/CORS, rate limiting, Multer upload validation, and centralized error handling.
- `server/routes/`: Express route definitions mapped to controllers.
- `server/controllers/`: HTTP parsing, response formatting, status codes, delegation to services.
- `server/services/`: Business rules, matching score, OTP lifecycle, auto-suspension, audit logging, and orchestration.
- `server/repositories/`: Data access and persistence abstraction (`.data/campus-connect-db.json`), designed to allow replacing with Mongoose/MongoDB without changing service/controller contracts.
- `server/ws/`: Real-time WebSocket connection registry, `emitToUser`, `disconnectUserSockets`, and `message:send` handling.

## Single-Tenant MVP

Per the Architecture Design Section 3–4 ("If the project is only for one college, remove the tenant layer for the MVP"), multi-tenancy is omitted for the MVP to keep the data model simple.
