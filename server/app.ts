import path from 'node:path';
import express from 'express';
import { createAuthMiddleware, sendApiError } from './auth.ts';
import { env } from './config/env.ts';
import { errorHandler } from './middlewares/errorHandler.ts';
import { securityHeadersAndCors } from './middlewares/security.ts';
import { createAdminRouter } from './routes/adminRoutes.ts';
import { createAuthRouter } from './routes/authRoutes.ts';
import { createChatSafetyRouter } from './routes/chatSafetyRoutes.ts';
import { createHousingRouter } from './routes/housingRoutes.ts';
import { createMatchingRouter } from './routes/matchingRoutes.ts';
import { createNotificationRouter } from './routes/notificationRoutes.ts';
import { createProfileRouter } from './routes/profileRoutes.ts';
import { createVerificationRouter } from './routes/verificationRoutes.ts';
import { findUserById, loadDatabase, saveDatabase } from './store.ts';
import type { AppContext } from './types/context.ts';
import type { DatabaseSchema } from './types.ts';

export interface CreateAppOptions {
  db?: DatabaseSchema;
  save?: () => void;
  emitToUser?: (userId: string, event: string, payload: unknown) => void;
  disconnectUserSockets?: (userId: string, reason: string) => void;
  skipFrontendStatic?: boolean;
}

export async function createApp(options: CreateAppOptions = {}) {
  const db = options.db ?? loadDatabase();
  const ctx: AppContext = {
    db,
    save: options.save ?? (() => saveDatabase(db)),
    emitToUser: options.emitToUser ?? (() => {}),
    disconnectUserSockets: options.disconnectUserSockets ?? (() => {}),
  };

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));
  app.use(securityHeadersAndCors);

  const authenticate = createAuthMiddleware((id) => findUserById(db, id));

  app.get('/api/health', (_req, res) => {
    res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', createAuthRouter(ctx, authenticate));
  app.use('/api/profile', createProfileRouter(ctx, authenticate));
  app.use('/api/verification', createVerificationRouter(ctx, authenticate));
  app.use('/api', createMatchingRouter(ctx, authenticate));
  app.use('/api', createChatSafetyRouter(ctx, authenticate));
  app.use('/api', createHousingRouter(ctx, authenticate));
  app.use('/api/notifications', createNotificationRouter(ctx, authenticate));
  app.use('/api/admin', createAdminRouter(ctx, authenticate));

  app.use('/api', (_req, res) => {
    sendApiError(res, 404, 'NOT_FOUND', 'API endpoint not found.');
  });

  app.use(errorHandler);

  if (!options.skipFrontendStatic) {
    if (!env.isProd) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(process.cwd(), 'dist');
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return { app, ctx };
}
