# Business Rules — Campus Connect

- **BR-001 (One Account Per Mobile):** Each normalized mobile number maps to at most one user account.
- **BR-002 (Trust Level Gate):** Students at `L1` can browse and use chat only. `L2` (admin-approved admission document) is required on the server for roommate matching (`/api/matches`) and roommate requests (`/api/requests`). `L3` is granted only after college email OTP verification.
- **BR-003 (Duplicate Gov ID Flagging):** Government ID numbers are normalized and HMAC-hashed (`idFingerprintHmac`). Matching an existing user's fingerprint sets `duplicateIdFlag = true` for admin review without exposing raw ID numbers.
- **BR-004 (Deterministic Matching):** `computeDeterministicMatch` calculates 0–100 across City/Area (25), Budget (25), Branch (20), Lifestyle/Food (20), and Sleep/Cleanliness (10), excluding dimensions where either student has missing data and normalizing by included weights.
- **BR-005 (Roommate Requests):** Only one active (`pending` or `accepted`) request is allowed per student pair. Accepting a request idempotently creates or reuses a 1-to-1 conversation.
- **BR-006 (Bidirectional Block):** If user A blocks user B, neither A nor B can send messages to the other via REST or WebSocket.
- **BR-007 (Auto-Suspension):** 3 distinct reporters targeting a student within a rolling 7-day window automatically sets `accountStatus = 'suspended'`, increments `sessionVersion`, and disconnects active WebSockets. Duplicate reports from the same reporter within 7 days do not inflate the count.
- **BR-008 (Public Listing Visibility):** Only properties with `approvalStatus === 'approved'` appear in public search (`GET /api/listings`). Owners and admins can view non-approved listings they own or moderate.
- **BR-009 (Audit Trail):** Every admin document access, document decision, listing decision, and user moderation action writes an immutable `adminAuditLogs` entry.
