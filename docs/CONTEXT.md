# Project Context — Campus Connect

- **Project name:** Campus Connect ("Connect before you arrive")
- **Project purpose:** Student community and verified housing platform helping incoming and existing college students connect with compatible roommates, discover admin-approved housing (hostels, PGs, flats), and communicate via 1-to-1 real-time chat with safety and moderation controls.
- **Target users:**
  - Students (Trust Levels L1 Basic, L2 Document-Reviewed, L3 College-Email Verified)
  - Property Owners (Hostel / PG / Flat owners)
  - Administrators (Document reviewers, owner/listing verifiers, safety moderators)
- **Core modules:**
  1. Identity & Authentication (Mobile OTP, JWT with `sessionVersion`)
  2. Verification Center (L1 Gov ID + Selfie, L2 Admission Proof review, L3 College Email OTP, private upload storage)
  3. Student Profiles & Roommate Preferences
  4. Deterministic Roommate Matching & Roommate Requests
  5. 1-to-1 Real-time Chat (WebSocket `/ws` + REST history with idempotency)
  6. Housing Discovery, Enquiries & Reviews (Owner onboarding + Admin approval)
  7. Safety & Moderation (Bidirectional Block, Reporting, 7-day 3-reporter Auto-Suspension)
  8. Notifications & Admin Console (Audit logs, user/doc/listing moderation)
- **Technology stack:**
  - Frontend: React 19, TypeScript, Vite, Tailwind CSS (in `src/`)
  - Backend: Node.js, Express 4, Multer, `ws` WebSocket server, TypeScript (`tsx`)
  - Persistence: JSON file store (`.data/campus-connect-db.json`) behind a repository/store abstraction (`server/repositories/`), designed for straightforward swap to MongoDB/Mongoose per PRD/Architecture.
- **Backend architecture:** Modular monolith (`server.ts` entry → `server/app.ts` → `routes` → `controllers` → `services` → `repositories` + `server/ws/`).
- **Authentication strategy:** Short-lived HS256 JWT (`6h`) with server-side `sessionVersion` and `accountStatus` checks on both Express REST and WebSocket handshakes.
- **Authorization strategy:** Server-enforced RBAC (`student`, `owner`, `admin`), student trust-level middleware (`L1` / `L2` / `L3`), and object-level ownership/membership checks.
- **Current implementation status:** Core MVP endpoints and frontend views implemented; refactoring from monolithic `server.ts` into modular layered architecture with tests and `/docs` context system.
- **Current development phase:** Backend modularization, hardening, and verification.
- **Important constraints:**
  - Preserve existing `/api/*` and `/ws` contracts expected by `src/App.tsx`.
  - Keep sensitive verification uploads in `.private-uploads/` outside the public web root.
  - Never commit `.env`, `.data/`, or `.private-uploads/`.
