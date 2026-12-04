import crypto from 'node:crypto';
import { Router, type RequestHandler } from 'express';
import { sendApiError, type AuthenticatedRequest } from '../middlewares/auth.js';
import { env } from '../config/env.js';
import { checkRateLimit } from '../middlewares/rateLimit.js';
import { findUserById, formatClock12h, formatTimeNow, isBlockedBetween } from '../repositories/store.js';
import type { AppContext } from '../types/context.js';

export function createChatSafetyRouter(ctx: AppContext, authenticate: RequestHandler): Router {
  const router = Router();
  const { db, save, emitToUser, disconnectUserSockets } = ctx;

  router.get('/conversations', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const threads = db.conversations
      .filter((c) => c.participantIds.includes(user.id))
      .map((conv) => {
        const otherId = conv.participantIds.find((id) => id !== user.id)!;
        const otherUser = findUserById(db, otherId);
        const otherProfile = db.studentProfiles.find((p) => p.userId === otherId);
        const msgs = db.messages
          .filter((m) => m.conversationId === conv.id)
          .sort((a, b) => a.createdAtMs - b.createdAtMs);
        const lastMsg = msgs[msgs.length - 1];
        const blockedByMe = db.blocks.some(
          (b) => b.blockerId === user.id && b.blockedId === otherId
        );
        const blockedBetween = isBlockedBetween(db, user.id, otherId);

        return {
          id: conv.id,
          participantId: otherId,
          participantName: otherUser?.displayName || 'Campus Member',
          participantAvatar: otherProfile?.avatar || '',
          verificationBadge:
            otherUser?.role === 'owner'
              ? 'Verified Owner'
              : otherUser?.trustLevel === 'L3'
                ? 'L3 Verified'
                : 'L2 Approved',
          subtitle: conv.subtitle,
          lastTimestamp: lastMsg ? lastMsg.timestamp : 'New',
          lastPreview: lastMsg ? lastMsg.text : 'Start a conversation',
          blocked: blockedBetween,
          blockedByMe,
          messages: msgs.map((m) => ({
            id: m.id,
            sender: m.senderId === user.id ? 'me' : 'them',
            text: m.text,
            timestamp: m.timestamp,
            status: m.status,
          })),
        };
      });

    res.json({ success: true, threads });
  });

  router.get('/conversations/:id/messages', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const conv = db.conversations.find((c) => c.id === req.params.id);
    if (!conv || !conv.participantIds.includes(user.id)) {
      return sendApiError(res, 403, 'FORBIDDEN', 'You do not have access to this conversation.');
    }

    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, Math.floor(rawLimit))) : 50;
    const beforeMs = req.query.beforeMs !== undefined ? Number(req.query.beforeMs) : null;

    let msgs = db.messages
      .filter((m) => m.conversationId === conv.id)
      .sort((a, b) => a.createdAtMs - b.createdAtMs);

    if (beforeMs !== null && Number.isFinite(beforeMs)) {
      msgs = msgs.filter((m) => m.createdAtMs < beforeMs);
    }

    const hasMore = msgs.length > limit;
    const page = msgs.slice(-limit);

    res.json({
      success: true,
      hasMore,
      messages: page.map((m) => ({
        id: m.id,
        sender: m.senderId === user.id ? 'me' : 'them',
        text: m.text,
        timestamp: m.timestamp,
        createdAtMs: m.createdAtMs,
        status: m.status,
      })),
    });
  });

  router.post(
    '/conversations/:id/messages',
    authenticate,
    (req: AuthenticatedRequest, res) => {
      const user = req.user!;
      if (!checkRateLimit(`chat:${user.id}`, 40, 60 * 1000)) {
        return sendApiError(res, 429, 'RATE_LIMITED', 'Slow down — message rate limit reached.');
      }
      const conv = db.conversations.find((c) => c.id === req.params.id);
      if (!conv || !conv.participantIds.includes(user.id)) {
        return sendApiError(res, 403, 'FORBIDDEN', 'You do not have access to this conversation.');
      }

      const otherId = conv.participantIds.find((id) => id !== user.id)!;
      if (isBlockedBetween(db, user.id, otherId)) {
        return sendApiError(
          res,
          403,
          'BLOCKED_CONVERSATION',
          'Messaging is blocked in both directions.'
        );
      }

      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const idempotencyKey =
        typeof req.body?.idempotencyKey === 'string' && req.body.idempotencyKey
          ? req.body.idempotencyKey
          : crypto.randomUUID();
      if (!text || text.length > 1000) {
        return sendApiError(
          res,
          400,
          'VALIDATION_ERROR',
          'Message must be between 1 and 1000 characters.'
        );
      }

      const existing = db.messages.find(
        (m) => m.conversationId === conv.id && m.idempotencyKey === idempotencyKey
      );
      if (existing) {
        return res.json({
          success: true,
          message: {
            id: existing.id,
            sender: existing.senderId === user.id ? 'me' : 'them',
            text: existing.text,
            timestamp: existing.timestamp,
            status: existing.status,
          },
        });
      }

      const msg = {
        id: `msg-${crypto.randomUUID()}`,
        conversationId: conv.id,
        senderId: user.id,
        text,
        idempotencyKey,
        timestamp: formatClock12h(),
        createdAtMs: Date.now(),
        status: 'Delivered' as const,
      };
      db.messages.push(msg);
      conv.updatedAt = new Date().toISOString();
      save();

      emitToUser(otherId, 'message:new', { conversationId: conv.id, message: msg });
      res.status(201).json({
        success: true,
        message: {
          id: msg.id,
          sender: 'me',
          text: msg.text,
          timestamp: msg.timestamp,
          status: msg.status,
        },
      });
    }
  );

  router.post('/blocks', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const targetUserId = typeof req.body?.targetUserId === 'string' ? req.body.targetUserId : '';
    if (!targetUserId || targetUserId === user.id) {
      return sendApiError(res, 400, 'VALIDATION_ERROR', 'Valid targetUserId required.');
    }
    const exists = db.blocks.some(
      (b) => b.blockerId === user.id && b.blockedId === targetUserId
    );
    if (!exists) {
      db.blocks.push({
        id: `blk-${crypto.randomUUID().slice(0, 8)}`,
        blockerId: user.id,
        blockedId: targetUserId,
        createdAt: new Date().toISOString(),
      });
      save();
    }
    res.json({ success: true });
  });

  router.delete('/blocks/:targetUserId', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    db.blocks = db.blocks.filter(
      (b) => !(b.blockerId === user.id && b.blockedId === req.params.targetUserId)
    );
    save();
    res.json({ success: true });
  });

  router.post('/reports', authenticate, (req: AuthenticatedRequest, res) => {
    const reporter = req.user!;
    const targetId = typeof req.body?.targetId === 'string' ? req.body.targetId : '';
    const targetName =
      typeof req.body?.targetName === 'string' ? req.body.targetName.trim() : 'Reported item';
    const targetType = req.body?.targetType === 'Listing' ? 'Listing' : 'Student';
    const category =
      typeof req.body?.category === 'string' && req.body.category.trim()
        ? req.body.category.trim()
        : 'Safety concern';
    const details =
      typeof req.body?.details === 'string' ? req.body.details.trim().slice(0, 500) : '';

    if (!targetId) {
      return sendApiError(res, 400, 'VALIDATION_ERROR', 'Target ID is required.');
    }

    const now = Date.now();
    const alreadyReported = db.reports.some(
      (r) =>
        r.reporterId === reporter.id &&
        r.targetId === targetId &&
        now - r.createdAtMs <= env.sevenDaysMs
    );

    if (!alreadyReported) {
      db.reports.unshift({
        id: `rep-${crypto.randomUUID().slice(0, 8)}`,
        reporterId: reporter.id,
        targetId,
        targetName,
        targetType,
        category,
        details,
        createdAt: formatTimeNow(),
        createdAtMs: now,
        status: 'Open',
      });
    }

    const distinctReporters = new Set(
      db.reports
        .filter((r) => r.targetId === targetId && now - r.createdAtMs <= env.sevenDaysMs)
        .map((r) => r.reporterId)
    );

    let autoSuspended = false;
    if (targetType === 'Student' && distinctReporters.size >= 3) {
      const targetUser = findUserById(db, targetId);
      if (targetUser && targetUser.accountStatus === 'active') {
        targetUser.accountStatus = 'suspended';
        targetUser.sessionVersion += 1;
        autoSuspended = true;
        disconnectUserSockets(targetUser.id, 'Account automatically suspended after 3 safety reports.');
      }
      db.reports.forEach((r) => {
        if (r.targetId === targetId) r.status = 'Auto-Suspended';
      });
    }

    save();
    res.status(201).json({
      success: true,
      distinctReporterCount: distinctReporters.size,
      autoSuspended,
    });
  });

  return router;
}
