export type RouteId =
  | 'roommates'
  | 'housing'
  | 'housing-detail'
  | 'messages'
  | 'verification'
  | 'profile'
  | 'owner'
  | 'admin'
  | 'signin';

export type RoleMode = 'student' | 'owner' | 'admin';

export type TrustLevel = 'L1' | 'L2' | 'L3';

export interface ScoreBar {
  label: string;
  score: number;
  max: number;
  valueLabel: string;
}

export interface RoommateCandidate {
  id: string;
  name: string;
  verificationLevel: 'L2' | 'L3';
  branch: string;
  year: string;
  college: string;
  area: string;
  city: string;
  budgetMin: number;
  budgetMax: number;
  budgetLabel: string;
  sleepSchedule: 'Early sleeper' | 'Flexible' | 'Night owl';
  foodPreference: 'Vegetarian' | 'No preference';
  avatar: string;
  bio: string;
  highlights: Array<{ icon: string; label: string }>;
  tags: string[];
  baseScore: number;
  baseBars: ScoreBar[];
}

export type PropertyType = 'Flat' | 'PG' | 'Hostel';
export type ListingApprovalStatus = 'approved' | 'pending' | 'rejected';

export interface HousingListing {
  id: string;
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
  ownerName: string;
  ownerVerified: boolean;
  approvalStatus: ListingApprovalStatus;
  image: string;
  imageAlt: string;
  rejectionReason?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'them';
  text: string;
  timestamp: string;
  status?: string;
}

export interface ChatThread {
  id: string;
  participantName: string;
  participantAvatar: string;
  verificationBadge: 'L3 Verified' | 'L2 Approved' | 'Verified Owner';
  subtitle: string;
  lastTimestamp: string;
  unreadCount: number;
  blocked: boolean;
  messages: ChatMessage[];
}

export interface StudentProfile {
  displayName: string;
  initials: string;
  phoneMasked: string;
  college: string;
  branch: string;
  year: string;
  preferredCity: string;
  preferredArea: string;
  budgetMin: number;
  budgetMax: number;
  sleepSchedule: 'Early sleeper (10:30 PM)' | 'Flexible' | 'Night owl';
  foodPreference: 'Vegetarian' | 'No preference';
  trustLevel: TrustLevel;
  l2ApprovedDate: string;
  collegeEmail?: string;
}

export interface VerificationDocument {
  id: string;
  fileName: string;
  status: 'Approved' | 'Private' | 'Pending review' | 'Rejected';
  icon: 'description' | 'badge';
  rejectionReason?: string;
}

export interface HousingEnquiry {
  id: string;
  listingId: string;
  listingTitle: string;
  studentName: string;
  studentTrust: string;
  moveInDate: string;
  message: string;
  createdAt: string;
  status: 'New' | 'Replied';
  ownerReply?: string;
}

export interface AdminDocQueueItem {
  id: string;
  studentName: string;
  courseLabel: string;
  documentName: string;
  idCheckNote: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
}

export interface SafetyReport {
  id: string;
  targetName: string;
  targetType: 'Student' | 'Listing';
  reason: string;
  details: string;
  reportedBy: string;
  createdAt: string;
  status: 'Open' | 'Resolved' | 'Auto-Suspended';
}

export interface AutoSuspendedAccount {
  id: string;
  accountCode: string;
  reportRatio: string;
  note: string;
  status: 'Suspended' | 'Reinstated';
}

export interface AuditEvent {
  id: string;
  time: string;
  summary: string;
}
