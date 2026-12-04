import { Router, type RequestHandler } from 'express';
import type { AuthenticatedRequest } from '../middlewares/auth.js';
import type { AppContext } from '../types/context.js';

export function createNotificationRouter(ctx: AppContext, authenticate: RequestHandler): Router {
  const router = Router();
  const { db, save } = ctx;

  router.get('/', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const list = db.notifications.filter((n) => n.recipientId === user.id);
    res.json({ success: true, notifications: list });
  });

  router.post('/read-all', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    db.notifications.forEach((n) => {
      if (n.recipientId === user.id) n.read = true;
    });
    save();
    res.json({ success: true });
  });

  return router;
}
