import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { env } from './config/env.js';
import { createAuthMiddleware, sendApiError } from './middlewares/auth.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { securityHeadersAndCors } from './middlewares/security.js';
import { findUserById, loadDatabase, saveDatabase } from './repositories/store.js';
import { createAdminRouter } from './routes/adminRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createChatSafetyRouter } from './routes/chatSafetyRoutes.js';
import { createHousingRouter } from './routes/housingRoutes.js';
import { createMatchingRouter } from './routes/matchingRoutes.js';
import { createNotificationRouter } from './routes/notificationRoutes.js';
import { createProfileRouter } from './routes/profileRoutes.js';
import { createVerificationRouter } from './routes/verificationRoutes.js';
import type { AppContext } from './types/context.js';
import type { DatabaseSchema } from './types/index.js';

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
    res.json({
      success: true,
      status: 'ok',
      database: env.mongodbUri ? 'mongodb' : 'json',
      timestamp: new Date().toISOString(),
    });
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

  // Serve built frontend bundle when deployed together in production (e.g. ../dist)
  const monorepoDistDir = path.resolve(process.cwd(), '..', 'dist');
  const localDistDir = path.resolve(process.cwd(), 'dist');
  const staticDir = fs.existsSync(path.join(monorepoDistDir, 'index.html'))
    ? monorepoDistDir
    : fs.existsSync(path.join(localDistDir, 'index.html'))
      ? localDistDir
      : null;

  if (!options.skipFrontendStatic && env.isProd && staticDir) {
    app.use(express.static(staticDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.json({
        success: true,
        service: 'campus-connect-backend',
        status: 'ok',
        health: '/api/health',
      });
    });
  }

  return { app, ctx };
}
