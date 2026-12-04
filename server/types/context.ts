import type { DatabaseSchema } from '../types.ts';

export interface AppContext {
  db: DatabaseSchema;
  save: () => void;
  emitToUser: (userId: string, event: string, payload: unknown) => void;
  disconnectUserSockets: (userId: string, reason: string) => void;
}
