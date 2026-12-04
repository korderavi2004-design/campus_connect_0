import mongoose, { Schema } from 'mongoose';

export interface MongoCollectionModel {
  deleteMany(filter: Record<string, unknown>): Promise<unknown>;
  bulkWrite(ops: unknown[], options?: { ordered?: boolean }): Promise<unknown>;
  countDocuments(): Promise<number>;
  find(
    filter: Record<string, unknown>,
    projection?: Record<string, unknown>
  ): { lean(): Promise<unknown[]> };
}

function createFlexibleModel(
  name: string,
  collectionName: string,
  extraIndexes?: (schema: Schema) => void
): MongoCollectionModel {
  if (mongoose.models[name]) {
    return mongoose.models[name] as unknown as MongoCollectionModel;
  }
  const schema = new Schema({}, { strict: false, versionKey: false, collection: collectionName });
  if (extraIndexes) {
    extraIndexes(schema);
  }
  return mongoose.model(name, schema) as unknown as MongoCollectionModel;
}

export const UserModel = createFlexibleModel('User', 'users', (s) => {
  s.index({ id: 1 }, { unique: true });
  s.index({ mobile: 1 }, { unique: true });
});

export const StudentProfileModel = createFlexibleModel('StudentProfile', 'studentProfiles', (s) => {
  s.index({ userId: 1 }, { unique: true });
});

export const VerificationCaseModel = createFlexibleModel('VerificationCase', 'verificationCases', (s) => {
  s.index({ id: 1 }, { unique: true });
  s.index({ userId: 1 });
});

export const OtpChallengeModel = createFlexibleModel('OtpChallenge', 'otpChallenges', (s) => {
  s.index({ id: 1 }, { unique: true });
  s.index({ target: 1, purpose: 1 });
});

export const RoommateRequestModel = createFlexibleModel('RoommateRequest', 'roommateRequests', (s) => {
  s.index({ id: 1 }, { unique: true });
  s.index({ senderId: 1, recipientId: 1 });
});

export const ConversationModel = createFlexibleModel('Conversation', 'conversations', (s) => {
  s.index({ id: 1 }, { unique: true });
  s.index({ participantIds: 1 });
});

export const MessageModel = createFlexibleModel('Message', 'messages', (s) => {
  s.index({ id: 1 }, { unique: true });
  s.index({ conversationId: 1, idempotencyKey: 1 }, { unique: true });
});

export const PropertyModel = createFlexibleModel('Property', 'properties', (s) => {
  s.index({ id: 1 }, { unique: true });
  s.index({ approvalStatus: 1, city: 1 });
});

export const EnquiryModel = createFlexibleModel('Enquiry', 'enquiries', (s) => {
  s.index({ id: 1 }, { unique: true });
  s.index({ listingId: 1 });
});

export const ReviewModel = createFlexibleModel('Review', 'reviews', (s) => {
  s.index({ id: 1 }, { unique: true });
  s.index({ listingId: 1 });
});

export const ReportModel = createFlexibleModel('Report', 'reports', (s) => {
  s.index({ id: 1 }, { unique: true });
  s.index({ targetId: 1, createdAtMs: -1 });
});

export const BlockModel = createFlexibleModel('Block', 'blocks', (s) => {
  s.index({ id: 1 }, { unique: true });
  s.index({ blockerId: 1, blockedId: 1 });
});

export const NotificationModel = createFlexibleModel('Notification', 'notifications', (s) => {
  s.index({ id: 1 }, { unique: true });
  s.index({ recipientId: 1 });
});

export const AdminAuditLogModel = createFlexibleModel('AdminAuditLog', 'adminAuditLogs', (s) => {
  s.index({ id: 1 }, { unique: true });
});
