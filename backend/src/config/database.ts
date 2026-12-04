import mongoose from 'mongoose';
import { logEvent } from './logger.js';
import {
  AdminAuditLogModel,
  BlockModel,
  ConversationModel,
  EnquiryModel,
  MessageModel,
  NotificationModel,
  OtpChallengeModel,
  PropertyModel,
  ReportModel,
  ReviewModel,
  RoommateRequestModel,
  StudentProfileModel,
  UserModel,
  VerificationCaseModel,
  type MongoCollectionModel,
} from '../models/collections.js';
import type { DatabaseSchema } from '../types/index.js';

interface CollectionMapping<K extends keyof DatabaseSchema> {
  key: K;
  model: MongoCollectionModel;
  pk: string;
}

const COLLECTION_MAPPINGS: Array<CollectionMapping<keyof DatabaseSchema>> = [
  { key: 'users', model: UserModel, pk: 'id' },
  { key: 'studentProfiles', model: StudentProfileModel, pk: 'userId' },
  { key: 'verificationCases', model: VerificationCaseModel, pk: 'id' },
  { key: 'otpChallenges', model: OtpChallengeModel, pk: 'id' },
  { key: 'roommateRequests', model: RoommateRequestModel, pk: 'id' },
  { key: 'conversations', model: ConversationModel, pk: 'id' },
  { key: 'messages', model: MessageModel, pk: 'id' },
  { key: 'properties', model: PropertyModel, pk: 'id' },
  { key: 'enquiries', model: EnquiryModel, pk: 'id' },
  { key: 'reviews', model: ReviewModel, pk: 'id' },
  { key: 'reports', model: ReportModel, pk: 'id' },
  { key: 'blocks', model: BlockModel, pk: 'id' },
  { key: 'notifications', model: NotificationModel, pk: 'id' },
  { key: 'adminAuditLogs', model: AdminAuditLogModel, pk: 'id' },
];

let saveQueue: Promise<void> = Promise.resolve();

async function syncCollection(
  model: MongoCollectionModel,
  pk: string,
  items: Array<Record<string, any>>
) {
  const keys = items.map((item) => item[pk]).filter((v) => v !== undefined);
  if (keys.length === 0) {
    await model.deleteMany({});
    return;
  }
  await model.deleteMany({ [pk]: { $nin: keys } });
  const ops = items.map((item) => ({
    replaceOne: {
      filter: { [pk]: item[pk] },
      replacement: { ...item },
      upsert: true,
    },
  }));
  await model.bulkWrite(ops, { ordered: false });
}

export async function syncDatabaseToMongo(db: DatabaseSchema): Promise<void> {
  await Promise.all(
    COLLECTION_MAPPINGS.map(({ key, model, pk }) =>
      syncCollection(model, pk, db[key] as Array<Record<string, any>>)
    )
  );
}

export function queueMongoSync(db: DatabaseSchema): void {
  const snapshot = structuredClone(db);
  saveQueue = saveQueue
    .then(() => syncDatabaseToMongo(snapshot))
    .catch((err) => {
      logEvent('error', 'Failed to sync database state to MongoDB', {
        error: err instanceof Error ? err.message : 'Unknown error',
      });
    });
}

export async function connectAndLoadMongoDatabase(
  uri: string,
  createSeed: () => DatabaseSchema
): Promise<DatabaseSchema> {
  await mongoose.connect(uri);
  logEvent('info', 'Connected to MongoDB Atlas via Mongoose');

  const userCount = await UserModel.countDocuments();
  if (userCount === 0) {
    const seed = createSeed();
    await syncDatabaseToMongo(seed);
    logEvent('info', 'Seeded empty MongoDB Atlas database with baseline Campus Connect data');
    return seed;
  }

  const loaded: Record<string, unknown[]> = {};
  await Promise.all(
    COLLECTION_MAPPINGS.map(async ({ key, model }) => {
      const docs = await model.find({}, { _id: 0 }).lean();
      loaded[key] = docs;
    })
  );

  return loaded as unknown as DatabaseSchema;
}
