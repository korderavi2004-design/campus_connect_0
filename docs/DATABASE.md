# Database Schema — Campus Connect

Persisted in `.data/campus-connect-db.json` via `server/repositories/db.ts` (structured to mirror the 14 Mongoose collections in Architecture Section 4).

## Collections / Entities

1. **users** (`UserRecord`)
   - `id` (PK), `mobile` (unique normalized `+91XXXXXXXXXX`), `role` (`student` | `owner` | `admin`), `trustLevel` (`L1` | `L2` | `L3`), `accountStatus` (`active` | `suspended` | `banned`), `sessionVersion` (number), `displayName`, `initials`, `collegeEmail?`, `l2ApprovedDate?`, `ownerVerified?`, `createdAt`.
2. **studentProfiles** (`StudentProfileRecord`)
   - `userId` (FK → `users.id`), `displayName`, `college`, `branch`, `year`, `preferredCity`, `preferredArea`, `budgetMin`, `budgetMax`, `sleepSchedule`, `foodPreference`, `bio`, `avatar`, `verificationLevel`, `highlights`, `tags`.
3. **verificationCases** (`VerificationCaseRecord`)
   - `id` (PK), `userId` (FK), `docType` (`gov_id` | `selfie` | `admission`), `originalLabel`, `storedObjectName` (server-generated UUID filename), `mimeType`, `sizeBytes`, `idFingerprintHmac?`, `duplicateIdFlag` (boolean), `status` (`pending` | `approved` | `rejected` | `private`), `rejectionReason?`, `reviewedBy?`, `reviewedAt?`, `createdAt`.
4. **otpChallenges** (`OtpChallengeRecord`)
   - `id` (PK), `target` (mobile or email), `purpose` (`mobile_login` | `college_email`), `otpHash`, `salt`, `expiresAt`, `attempts`, `lockedUntil`, `lastSentAt`, `hourlySendTimestamps`.
5. **roommateRequests** (`RoommateRequestRecord`)
   - `id` (PK), `senderId`, `recipientId`, `status` (`pending` | `accepted` | `declined`), `createdAt`, `updatedAt`.
   - Constraint: At most one active (`pending` or `accepted`) request per user pair.
6. **conversations** (`ConversationRecord`)
   - `id` (PK), `participantIds` (`[string, string]`), `subtitle`, `createdAt`, `updatedAt`.
7. **messages** (`MessageRecord`)
   - `id` (PK), `conversationId` (FK), `senderId`, `text`, `idempotencyKey` (unique per conversation), `timestamp`, `createdAtMs`, `status`.
8. **properties** (`PropertyRecord`)
   - `id` (PK), `ownerId` (FK), `ownerName`, `ownerVerified`, `title`, `type` (`Flat` | `PG` | `Hostel`), `area`, `city`, `rent`, `deposit`, `occupancy`, `houseRules`, `amenitiesText`, `approvalStatus` (`draft` | `pending` | `approved` | `rejected` | `suspended`), `rejectionReason?`, `image`, `createdAt`.
9. **enquiries** (`EnquiryRecord`)
   - `id` (PK), `listingId` (FK), `studentId` (FK), `moveInDate`, `message`, `status` (`New` | `Replied`), `ownerReply?`, `createdAt`.
10. **reviews** (`ReviewRecord`)
    - `id` (PK), `listingId` (FK), `reviewerId` (FK), `reviewerName`, `rating` (1–5), `text`, `createdAt`.
11. **reports** (`ReportRecord`)
    - `id` (PK), `reporterId`, `targetId`, `targetName`, `targetType` (`Student` | `Listing`), `category`, `details`, `createdAt`, `createdAtMs`, `status` (`Open` | `Resolved` | `Auto-Suspended`).
12. **blocks** (`BlockRecord`)
    - `id` (PK), `blockerId`, `blockedId`, `createdAt`.
13. **notifications** (`NotificationRecord`)
    - `id` (PK), `recipientId`, `type`, `title`, `body`, `read`, `createdAt`.
14. **adminAuditLogs** (`AdminAuditLogRecord`)
    - `id` (PK), `adminId`, `action`, `target`, `reason`, `time`, `timestampIso` (append-only).
