# Input Validation — Campus Connect

All untrusted request inputs (body, params, query, file uploads) are validated server-side before reaching service logic.

- **Mobile Number:** Normalized to `+91` + 10 digits (`[6-9]\d{9}`). Invalid numbers return `400 VALIDATION_ERROR`.
- **OTP:** Exactly 6 numeric digits.
- **College Email:** Valid email format; must belong to an institutional domain (`.edu`, `.edu.in`, `.ac.in`).
- **Profile & Preferences:** `displayName`, `college`, `branch`, `year`, `preferredCity`, `preferredArea` trimmed and length-bounded; `budgetMin`/`budgetMax` non-negative integers with `budgetMax >= budgetMin`; `sleepSchedule` and `foodPreference` validated against allowed enums.
- **Verification Uploads:** `docType` in `['gov_id', 'selfie', 'admission']`; file <= 5 MB; extension & MIME in `jpg/jpeg/png/pdf` + magic-byte signature verification.
- **Chat Messages:** Non-empty trimmed string <= 2000 chars; non-empty `idempotencyKey`.
- **Listings & Reviews:** `type` in `['Flat', 'PG', 'Hostel']`; `rent > 0`, `deposit >= 0`; `rating` integer 1–5; `text` trimmed and bounded.
- **Admin Decisions:** Rejection/suspension/ban actions accept bounded `reason` strings; valid `action` enum checked.
