# API Contract — Campus Connect

Base path: `/api` (per DEC-001). All authenticated endpoints require `Authorization: Bearer <token>`.

## Health
- `GET /api/health` (Public) → `{ success: true, status: "ok", timestamp }`

## Authentication (`/api/auth`)
- `POST /api/auth/otp/request` (Public, rate-limited)
  - Body: `{ mobile }`
  - Rules: 30s resend gap, max 5 resends/hour.
  - Response: `{ success: true, mobileMasked, expiresInSeconds: 300, devMockOtp? }`
- `POST /api/auth/otp/verify` (Public, rate-limited)
  - Body: `{ mobile, otp, displayName? }`
  - Rules: 5-min expiry, locks for 15m after 5 wrong attempts.
  - Response: `{ success: true, token, user }`
- `POST /api/auth/demo-login` (Public, rate-limited)
  - Body: `{ persona: 'aarav' | 'kabir' | 'owner' | 'admin' }`
  - Response: `{ success: true, token, user }`
- `POST /api/auth/logout` (Auth) → increments `sessionVersion`
- `GET /api/auth/me` (Auth) → `{ success: true, user }`

## Student Profile (`/api/profile`)
- `GET /api/profile` (Auth) → `{ success: true, profile, user }`
- `PUT /api/profile` (Auth, Role: `student`) → updates safe profile & preference fields

## Verification (`/api/verification`)
- `GET /api/verification` (Auth) → `{ success: true, trustLevel, phoneMasked, collegeEmail, l2ApprovedDate, documents }`
- `POST /api/verification/upload` (Auth, Role: `student`, Multipart `file`)
  - Fields: `docType` (`gov_id` | `selfie` | `admission`), `idNumber?`
  - Limits: JPG/PNG/PDF, max 5MB, magic-byte verified.
- `POST /api/verification/college-email/request-otp` (Auth, Role: `student`)
- `POST /api/verification/college-email/verify-otp` (Auth, Role: `student`) → upgrades trust to `L3`

## Matching & Roommate Requests
- `GET /api/matches` (Auth, Role: `student`, Trust: `L2+`) → `{ success: true, candidates }`
- `POST /api/requests` (Auth, Role: `student`, Trust: `L2+`) → `{ recipientId }`
- `POST /api/requests/:id/respond` (Auth, Role: `student`, Trust: `L2+`) → `{ action: 'accept' | 'decline' }`

## Chat, Blocks & Reports
- `GET /api/conversations` (Auth) → `{ success: true, threads }`
- `GET /api/conversations/:id/messages` (Auth, membership check) → paginated messages (`limit`, `beforeMs?`, `hasMore`)
- `POST /api/conversations/:id/messages` (Auth, rate-limited) → `{ text, idempotencyKey }`
- `POST /api/blocks` (Auth) → `{ targetUserId }`
- `DELETE /api/blocks/:targetUserId` (Auth)
- `POST /api/reports` (Auth) → `{ targetId, targetName, targetType, category, details }`
- `WS /ws?token=<jwt>` → Events: `ws:connected`, `message:send`, `message:new`, `message:error`, `notification:new`, `session:revoked`

## Housing (`/api/listings` & `/api/owner`)
- `GET /api/listings` (Auth) → supports query filters `city`, `area`, `type`, `minRent`, `maxRent`, `wifiAndMeals`, `pgOrSharedFlat`, `kothrudArea`; returns only `approved` listings
- `GET /api/listings/:id` (Auth) → `{ success: true, listing, reviews }`
- `POST /api/listings/:id/enquiries` (Auth) → `{ moveInDate, message }`
- `POST /api/listings/:id/reviews` (Auth) → `{ rating, text }`
- `GET /api/owner/dashboard` (Auth, Role: `owner`) → `{ success: true, listings, enquiries }`
- `POST /api/owner/listings` (Auth, Role: `owner`)
- `PUT /api/owner/listings/:id` (Auth, Role: `owner`, ownership check)
- `POST /api/owner/enquiries/:id/reply` (Auth, Role: `owner`, ownership check)

## Notifications (`/api/notifications`)
- `GET /api/notifications` (Auth)
- `POST /api/notifications/read-all` (Auth)

## Admin (`/api/admin`, Role: `admin`)
- `GET /api/admin/overview` (Query: `q?`) → docQueue, allListings, suspendedAccounts, reports, auditLogs, users
- `GET /api/admin/documents/:id/access` → audited document metadata access
- `GET /api/admin/documents/:id/file` → audited private verification file stream (`ACCESS_PRIVATE_DOC_FILE`)
- `POST /api/admin/documents/:id/decision` → `{ decision: 'approve' | 'reject', reason? }`
- `POST /api/admin/listings/:id/decision` → `{ decision: 'approve' | 'reject' | 'suspend', reason? }`
- `POST /api/admin/users/:id/decision` → `{ decision: 'restore' | 'suspend' | 'ban', reason? }`
