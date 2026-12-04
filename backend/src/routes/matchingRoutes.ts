import crypto from 'node:crypto';
import { Router, type RequestHandler } from 'express';
import { requireTrust, sendApiError, type AuthenticatedRequest } from '../middlewares/auth.js';
import { computeDeterministicMatch } from '../services/matchingService.js';
import { findUserById, formatClock12h, isBlockedBetween } from '../repositories/store.js';
import type { AppContext } from '../types/context.js';

export function createMatchingRouter(ctx: AppContext, authenticate: RequestHandler): Router {
  const router = Router();
  const { db, save, emitToUser } = ctx;

  router.get('/matches', authenticate, requireTrust('L2'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const myProfile = db.studentProfiles.find((p) => p.userId === user.id);
    if (!myProfile) {
      return sendApiError(res, 404, 'PROFILE_NOT_FOUND', 'Complete your profile first.');
    }

    const candidates = db.studentProfiles
      .filter((cand) => {
        if (cand.userId === user.id) return false;
        const candUser = findUserById(db, cand.userId);
        if (!candUser || candUser.accountStatus !== 'active') return false;
        if (candUser.trustLevel === 'L1') return false;
        if (isBlockedBetween(db, user.id, cand.userId)) return false;
        return true;
      })
      .map((cand) => {
        const candUser = findUserById(db, cand.userId)!;
        const match = computeDeterministicMatch(myProfile, cand);
        const minK = cand.budgetMin
          ? `₹${cand.budgetMin.toLocaleString('en-IN')}`
          : 'Flexible';
        const maxK = cand.budgetMax
          ? `₹${cand.budgetMax.toLocaleString('en-IN')}`
          : '';
        const budgetLabel = maxK ? `${minK}–${maxK}/mo` : minK;

        const existingReq = db.roommateRequests.find(
          (r) =>
            (r.senderId === user.id && r.recipientId === cand.userId) ||
            (r.senderId === cand.userId && r.recipientId === user.id)
        );

        return {
          id: cand.userId,
          name: cand.displayName,
          verificationLevel: candUser.trustLevel,
          branch: cand.branch,
          year: cand.year,
          college: cand.college,
          area: cand.preferredArea,
          city: cand.preferredCity,
          budgetLabel,
          bio: cand.bio,
          avatar: cand.avatar,
          highlights: cand.highlights,
          tags: cand.tags,
          score: match.score,
          insufficientData: match.insufficientData,
          bars: match.bars,
          requestStatus: existingReq ? existingReq.status : null,
          requestDirection: existingReq
            ? existingReq.senderId === user.id
              ? 'outgoing'
              : 'incoming'
            : null,
          requestId: existingReq?.id || null,
        };
      })
      .sort((a, b) => {
        const scoreA = a.score ?? -1;
        const scoreB = b.score ?? -1;
        if (scoreB !== scoreA) return scoreB - scoreA;
        return a.id.localeCompare(b.id);
      });

    res.json({ success: true, candidates });
  });

  router.post('/requests', authenticate, requireTrust('L2'), (req: AuthenticatedRequest, res) => {
    const sender = req.user!;
    const recipientId = typeof req.body?.recipientId === 'string' ? req.body.recipientId : '';
    const recipient = findUserById(db, recipientId);
    if (!recipient || recipient.role !== 'student' || recipient.accountStatus !== 'active') {
      return sendApiError(res, 404, 'USER_NOT_FOUND', 'Candidate not found.');
    }
    if (recipient.id === sender.id) {
      return sendApiError(res, 400, 'VALIDATION_ERROR', 'Cannot send a request to yourself.');
    }
    if (isBlockedBetween(db, sender.id, recipient.id)) {
      return sendApiError(res, 403, 'BLOCKED', 'Interaction is blocked between these users.');
    }

    const duplicate = db.roommateRequests.find(
      (r) =>
        ((r.senderId === sender.id && r.recipientId === recipient.id) ||
          (r.senderId === recipient.id && r.recipientId === sender.id)) &&
        r.status !== 'declined'
    );
    if (duplicate) {
      return sendApiError(
        res,
        409,
        'DUPLICATE_REQUEST',
        'An active or accepted roommate request already exists with this student.'
      );
    }

    const newReq = {
      id: `req-${crypto.randomUUID().slice(0, 8)}`,
      senderId: sender.id,
      recipientId: recipient.id,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.roommateRequests.push(newReq);

    db.notifications.unshift({
      id: `notif-${crypto.randomUUID()}`,
      recipientId: recipient.id,
      type: 'request',
      title: `New roommate request from ${sender.displayName}`,
      body: 'Review their compatibility breakdown and accept or decline.',
      read: false,
      createdAt: formatClock12h(),
    });

    save();
    emitToUser(recipient.id, 'notification:new', { unreadCount: 1 });
    res.status(201).json({ success: true, request: newReq });
  });

  router.post(
    '/requests/:id/respond',
    authenticate,
    requireTrust('L2'),
    (req: AuthenticatedRequest, res) => {
      const user = req.user!;
      const action =
        req.body?.action === 'accept'
          ? 'accepted'
          : req.body?.action === 'decline'
            ? 'declined'
            : null;
      if (!action) {
        return sendApiError(res, 400, 'VALIDATION_ERROR', 'Action must be accept or decline.');
      }
      const reqRecord = db.roommateRequests.find((r) => r.id === req.params.id);
      if (!reqRecord || reqRecord.recipientId !== user.id) {
        return sendApiError(res, 404, 'REQUEST_NOT_FOUND', 'Roommate request not found.');
      }
      if (reqRecord.status !== 'pending') {
        return res.json({ success: true, request: reqRecord });
      }
      reqRecord.status = action;
      reqRecord.updatedAt = new Date().toISOString();

      if (action === 'accepted') {
        const existsConv = db.conversations.find(
          (c) =>
            c.participantIds.includes(reqRecord.senderId) &&
            c.participantIds.includes(reqRecord.recipientId)
        );
        if (!existsConv) {
          db.conversations.unshift({
            id: `thread-${crypto.randomUUID().slice(0, 8)}`,
            participantIds: [reqRecord.senderId, reqRecord.recipientId],
            subtitle: 'Roommate request accepted · Encrypted session',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }
      }
      save();
      res.json({ success: true, request: reqRecord });
    }
  );

  return router;
}
