# Security Policy — Campus Connect

- **Authentication:** HS256 JWT with `sub`, `role`, `sessionVersion`, `iat`, `exp` (6h), `iss: 'campus-connect'`. Verified using `crypto.timingSafeEqual`.
- **Session Revocation:** Every authenticated REST request and WebSocket upgrade verifies `user.sessionVersion === jwt.sessionVersion` and `user.accountStatus === 'active'`. Logout, auto-suspension, and admin suspend/ban increment `sessionVersion` and close active WebSockets.
- **OTP Security:** OTPs are hashed with HMAC-SHA256 + per-challenge random salt, expire in 5 minutes, lock for 15 minutes after 5 failed attempts, enforce a 30-second resend cooldown, and cap at 5 sends per hour. Never logged in production.
- **Authorization:** Server-enforced `requireRole(...)`, `requireTrust('L2')`, and object-level ownership/membership checks on every protected route and WebSocket event.
- **File Upload Security:** Multer memory storage with 5 MB limit, allowlisted extensions/MIME types (`.jpg`, `.jpeg`, `.png`, `.pdf`), magic-byte signature verification (`verifyFileSignature`), server-generated UUID filenames, stored in `.private-uploads/` outside the static web root. Never exposed to other users.
- **HTTP Security & Rate Limiting:** Security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`), same-origin CORS allowlist, and sliding-window rate limits on OTP, login, and chat message endpoints.
- **Secrets:** `JWT_SECRET` and `ID_HMAC_KEY` read from environment variables (falling back to a 256-bit runtime-generated random key with a startup warning if unset; set both in production so tokens and ID HMACs persist across restarts). Never hardcoded or committed.
