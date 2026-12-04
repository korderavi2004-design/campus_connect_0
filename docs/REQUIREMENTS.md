# Backend Requirements — Campus Connect

Derived from `Campus Connect PRD v1.0` and verified against the existing frontend (`src/`).

| ID | Description | Source | Priority | Backend Impact | Status |
|---|---|---|---|---|---|
| REQ-001 | Mobile OTP signup/login (5m expiry, 5-attempt lock, 30s resend gap, max 5/hr) | PRD FR-01 | High | `authService`, `otpChallenges`, rate limit | Implemented |
| REQ-002 | Short-lived JWT with `sessionVersion` & `accountStatus` check + logout revocation | PRD FR-01 | High | `auth` middleware, `wsServer`, `users` | Implemented |
| REQ-003 | One account per normalized mobile number; safe duplicate handling | PRD FR-01 | High | `users` unique mobile check | Implemented |
| REQ-004 | Verification center: Gov ID, selfie, admission doc private uploads (JPG/PNG/PDF, <=5MB, magic bytes) | PRD FR-02 | High | `upload` middleware, `.private-uploads/`, `verificationService` | Implemented |
| REQ-005 | Duplicate Gov ID HMAC fingerprinting & flagging for admin review; no ID exposure | PRD FR-02 | High | `hmacIdFingerprint`, `verificationCases` | Implemented |
| REQ-006 | L3 trust upgrade via college email OTP | PRD FR-02, 3.1 | Medium | `verificationService`, `otpChallenges` | Implemented |
| REQ-007 | Student profile & roommate preferences CRUD with safe public projection | PRD FR-03 | High | `profileService`, `studentProfiles` | Implemented |
| REQ-008 | Deterministic 0–100 roommate matching (L2+ enforced, missing prefs excluded) | PRD FR-04, 6.1 | High | `matchingService`, `requireTrust('L2')` | Implemented |
| REQ-009 | Roommate requests (send, accept, decline; L2+ enforced; no duplicate active pairs; transactional conversation creation) | PRD FR-04, 6.2 | High | `matchingService` / `requestService`, `roommateRequests` | Implemented |
| REQ-010 | 1-to-1 chat over WebSocket (`/ws`) + REST history with JWT handshake, membership/block checks, and `idempotencyKey` | PRD FR-05 | High | `wsServer`, `chatService`, `conversations`, `messages` | Implemented |
| REQ-011 | Owner onboarding, property CRUD (draft/pending/approved/rejected/suspended), public search of approved listings only | PRD FR-06 | High | `housingService`, `properties` | Implemented |
| REQ-012 | Listing enquiries (owner notified & can reply) and listing reviews | PRD FR-06 | Medium | `housingService`, `enquiries`, `reviews` | Implemented |
| REQ-013 | Bidirectional user block (immediately halts chat in both directions) | PRD FR-07 | High | `safetyService`, `blocks`, `wsServer`, `chatService` | Implemented |
| REQ-014 | Safety reporting + rolling 7-day 3-distinct-reporter auto-suspension & session invalidation | PRD FR-07 | High | `safetyService`, `reports`, `disconnectUserSockets` | Implemented |
| REQ-015 | In-app notifications for requests, messages, verification, listings, and safety | PRD FR-08 | Medium | `notifications`, `emitToUser` | Implemented |
| REQ-016 | Admin console: doc queue, owner/listing verification, report moderation, user search, immutable `adminAuditLogs` & file access audit | PRD FR-08 | High | `adminService`, `adminAuditLogs` | Implemented |
| REQ-017 | Demo role/persona login (`ASSUMPTION` for academic MVP demo flow in `SignInView` & `AppHeader`) | Frontend `src/App.tsx` | Low | `POST /api/auth/demo-login` | Implemented |
