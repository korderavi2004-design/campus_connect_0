# Error Handling — Campus Connect

## Standard Error Format

Per PRD Section 8.4, all REST API errors return:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message.",
    "details": []
  }
}
```

## HTTP Status Mapping

- `400 Bad Request` — Validation errors, malformed input, invalid file type/size (`VALIDATION_ERROR`, `INVALID_FILE_TYPE`, `FILE_TOO_LARGE`).
- `401 Unauthorized` — Missing/invalid/expired JWT or revoked session (`UNAUTHENTICATED`, `INVALID_TOKEN`, `SESSION_REVOKED`).
- `403 Forbidden` — Insufficient role, trust level `< L2`, suspended account, or blocked conversation (`FORBIDDEN_ROLE`, `TRUST_LEVEL_REQUIRED`, `ACCOUNT_SUSPENDED`, `BLOCKED_CONVERSATION`).
- `404 Not Found` — Missing resource (`LISTING_NOT_FOUND`, `REQUEST_NOT_FOUND`, `USER_NOT_FOUND`).
- `409 Conflict` — Duplicate active request or invalid state transition (`DUPLICATE_REQUEST`, `INVALID_STATE`).
- `429 Too Many Requests` — Rate limit, OTP resend cooldown, or OTP attempt lock (`RATE_LIMITED`, `OTP_COOLDOWN`, `OTP_LOCKED`).
- `500 Internal Server Error` — Unexpected errors caught by centralized `errorHandler` middleware (no stack traces exposed to clients).
