# Architecture Decision Log — Campus Connect

## DEC-001
- **Decision:** Keep API routes under `/api/*` instead of `/api/v1/*`.
- **Why:** The existing AI Studio React frontend (`src/App.tsx`) calls `/api/*` across all views. Changing to `/api/v1/*` would break frontend compatibility without rewriting all client calls.
- **Alternatives considered:** Adding `/api/v1/*` aliases or migrating all frontend calls.
- **Impact:** 100% compatibility with the existing frontend; `/api/v1` can be mounted as an alias later if needed.
- **Date:** 2026-12-04

## DEC-002
- **Decision:** Keep the JSON file repository (`.data/campus-connect-db.json`) behind `server/repositories/db.ts` for the local MVP runtime, rather than requiring a live MongoDB Atlas connection to boot.
- **Why:** `mongoose` is not installed in `package.json` and no `MONGODB_URI` is configured in the workspace. Keeping persistence behind a repository abstraction lets the app run immediately while allowing a drop-in Mongoose repository later.
- **Alternatives considered:** Installing `mongoose` and requiring a local or Atlas MongoDB instance before the app can start.
- **Impact:** Zero external DB setup required to run and test locally; repository boundary keeps migration straightforward.
- **Date:** 2026-12-04

## DEC-003
- **Decision:** Keep native `ws` WebSocket server at `/ws?token=...` instead of switching to `socket.io`.
- **Why:** `src/App.tsx` connects directly via browser `WebSocket` to `/ws?token=...` using JSON `{ event, payload }` frames.
- **Alternatives considered:** Replacing `ws` with `socket.io` and rewriting frontend chat client.
- **Impact:** Preserves real-time chat and live notifications with zero frontend breakage.
- **Date:** 2026-12-04

## DEC-004
- **Decision:** Omit multi-tenant `tenantId` isolation for the MVP.
- **Why:** Architecture Design Section 4 explicitly advises removing the tenant layer for a single-college / MVP scope to avoid unnecessary complexity.
- **Alternatives considered:** Adding `tenants` and `tenantMemberships` collections.
- **Impact:** Simpler schemas and queries; `college` remains a profile/filter attribute.
- **Date:** 2026-12-04

## DEC-005
- **Decision:** Use Node.js built-in `node:test` and `node:assert/strict` for unit and integration tests.
- **Why:** Node v24 is installed and provides a fast, zero-dependency test runner compatible with `tsx`.
- **Alternatives considered:** Installing Jest or Vitest + Supertest.
- **Impact:** No dependency bloat; tests run directly with `node --import tsx --test`.
- **Date:** 2026-12-04

## DEC-006
- **Decision:** Log a startup warning and fall back to an ephemeral 256-bit random key when `JWT_SECRET` or `ID_HMAC_KEY` is unset in `NODE_ENV=production`, rather than crashing startup.
- **Why:** Allows zero-config cloud preview deployments (e.g., Render) to boot immediately without hardcoding secrets, while still encouraging explicit env vars for persistent sessions across restarts.
- **Alternatives considered:** Throwing a fatal startup error when env vars are missing.
- **Impact:** Unblocks preview deployments; restarts rotate ephemeral keys until `JWT_SECRET` and `ID_HMAC_KEY` are configured in environment variables.
- **Date:** 2026-12-04

## DEC-007
- **Decision:** Return `devMockOtp` in OTP request responses when `ENABLE_DEMO_OTP !== 'false'` (defaulting to enabled until an SMS/email provider is integrated).
- **Why:** No external SMS or email OTP provider is wired in the MVP; returning `devMockOtp` allows both `SignInView` and `VerificationCenterView` to display the 6-digit OTP on screen in preview/Render deployments.
- **Alternatives considered:** Suppressing `devMockOtp` whenever `NODE_ENV=production`.
- **Impact:** Unblocks end-to-end OTP testing on Render/Vercel; set `ENABLE_DEMO_OTP=false` once a real SMS/email provider is connected.
- **Date:** 2026-12-04
