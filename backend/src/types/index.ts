export type UserRole = 'student' | 'owner' | 'admin';
export type TrustLevel = 'L1' | 'L2' | 'L3';
export type AccountStatus = 'active' | 'suspended' | 'banned';

export interface UserRecord {
  id: string;
  mobile: string; // normalized +91XXXXXXXXXX
  role: UserRole;
  trustLevel: TrustLevel;
  accountStatus: AccountStatus;
  sessionVersion: number;
  displayName: string;
  initials: string;
  collegeEmail?: string;
  l2ApprovedDate?: string;
  ownerVerified?: boolean;
  createdAt: string;
}

export interface StudentProfileRecord {
  userId: string;
  displayName: string;
  college: string;
  branch: string;
  year: string;
  preferredCity: string;
  preferredArea: string;
  budgetMin: number | null;
  budgetMax: number | null;
  sleepSchedule: 'Early sleeper (10:30 PM)' | 'Flexible' | 'Night owl' | '';
  foodPreference: 'Vegetarian' | 'No preference' | '';
  bio: string;
  avatar: string;
  verificationLevel: TrustLevel;
  highlights: Array<{ icon: string; label: string }>;
  tags: string[];
}

export interface VerificationCaseRecord {
  id: string;
  userId: string;
  studentName: string;
  courseLabel: string;
  docType: 'gov_id' | 'selfie' | 'admission';
  originalLabel: string;
  storedObjectName: string;
  mimeType: string;
  sizeBytes: number;
  idFingerprintHmac?: string;
  duplicateIdFlag: boolean;
  status: 'pending' | 'approved' | 'rejected' | 'private';
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface OtpChallengeRecord {
  id: string;
  target: string; // mobile or email
  purpose: 'mobile_login' | 'college_email';
  otpHash: string;
  salt: string;
  expiresAt: number;
  attempts: number;
  lockedUntil: number | null;
  lastSentAt: number;
  hourlySendTimestamps: number[];
}

export interface RoommateRequestRecord {
  id: string;
  senderId: string;
  recipientId: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
  updatedAt: string;
}

export interface ConversationRecord {
  id: string;
  participantIds: [string, string];
  subtitle: string;
  createdAt: string;
  updatedAt: string;
}

export interface MessageRecord {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  idempotencyKey: string;
  timestamp: string;
  createdAtMs: number;
  status: 'Delivered' | 'Sent';
}

export type PropertyType = 'Flat' | 'PG' | 'Hostel';
export type ListingApprovalStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'suspended';

export interface PropertyRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerVerified: boolean;
  title: string;
  type: PropertyType;
  area: string;
  city: string;
  summaryLine: string;
  detailSubtitle: string;
  rent: number;
  deposit: number;
  occupancy: string;
  houseRules: string;
  amenitiesText: string;
  hasWifiAndMeals: boolean;
  isPgOrSharedFlat: boolean;
  isKothrudArea: boolean;
  approvalStatus: ListingApprovalStatus;
  rejectionReason?: string;
  image: string;
  imageAlt: string;
  createdAt: string;
}

export interface EnquiryRecord {
  id: string;
  listingId: string;
  listingTitle: string;
  studentId: string;
  studentName: string;
  studentTrust: string;
  moveInDate: string;
  message: string;
  createdAt: string;
  status: 'New' | 'Replied';
  ownerReply?: string;
}

export interface ReviewRecord {
  id: string;
  listingId: string;
  reviewerId: string;
  reviewerName: string;
  rating: number;
  text: string;
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  reporterId: string;
  targetId: string;
  targetName: string;
  targetType: 'Student' | 'Listing';
  category: string;
  details: string;
  createdAt: string;
  createdAtMs: number;
  status: 'Open' | 'Resolved' | 'Auto-Suspended';
}

export interface BlockRecord {
  id: string;
  blockerId: string;
  blockedId: string;
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  recipientId: string;
  type: 'request' | 'message' | 'verification' | 'listing' | 'safety';
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface AdminAuditLogRecord {
  id: string;
  adminId: string;
  action: string;
  target: string;
  reason: string;
  time: string;
  timestampIso: string;
}

export interface DatabaseSchema {
  users: UserRecord[];
  studentProfiles: StudentProfileRecord[];
  verificationCases: VerificationCaseRecord[];
  otpChallenges: OtpChallengeRecord[];
  roommateRequests: RoommateRequestRecord[];
  conversations: ConversationRecord[];
  messages: MessageRecord[];
  properties: PropertyRecord[];
  enquiries: EnquiryRecord[];
  reviews: ReviewRecord[];
  reports: ReportRecord[];
  blocks: BlockRecord[];
  notifications: NotificationRecord[];
  adminAuditLogs: AdminAuditLogRecord[];
}
