# Testing Strategy — Campus Connect

## Test Runner
- Uses Node.js built-in test runner (`node --import tsx --test tests/**/*.test.ts`).

## Priority Coverage (PRD Section 10 Acceptance Criteria)
1. **Unit Tests (`tests/unit/`):**
   - `matching.test.ts`: Deterministic compatibility score, missing preferences excluded (not penalized), insufficient data neutral state.
   - `auth.test.ts`: JWT sign/verify, expiry rejection, OTP HMAC hash/verify, ID HMAC normalization.
2. **Integration Tests (`tests/integration/`):**
   - `api.test.ts`:
     - AC-1: Level-1 student calling `GET /api/matches` or `POST /api/requests` receives `403 TRUST_LEVEL_REQUIRED`.
     - AC-2: OTP 5-minute expiry, lock after 5 wrong attempts, 30s resend cooldown, 5/hr limit.
     - AC-3: File upload accepts valid PNG/PDF <= 5MB and rejects invalid MIME/magic-bytes or >5MB.
     - AC-5: Chat message persistence and `idempotencyKey` deduplication.
     - AC-6: Block immediately prevents messaging in both directions.
     - AC-7: 3 distinct reporters in 7 days auto-suspends target and invalidates `sessionVersion` (2 reporters do not).
     - AC-8 & AC-9: Verification files hidden from students; admin file access and decisions write immutable `adminAuditLogs`.
     - AC-10: One account per mobile; duplicate Gov ID flagged for admin review.
