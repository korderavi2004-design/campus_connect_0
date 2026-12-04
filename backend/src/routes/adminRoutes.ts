import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router, type RequestHandler } from 'express';
import { requireRole, sendApiError, type AuthenticatedRequest } from '../middlewares/auth.js';
import { env } from '../config/env.js';
import {
  findUserById,
  formatClock12h,
  formatTimeNow,
  maskMobile,
  PRIVATE_UPLOAD_DIR,
} from '../repositories/store.js';
import type { AppContext } from '../types/context.js';

export function createAdminRouter(ctx: AppContext, authenticate: RequestHandler): Router {
  const router = Router();
  const { db, save, emitToUser, disconnectUserSockets } = ctx;

  router.use(authenticate, requireRole('admin'));

  router.get('/overview', (req: AuthenticatedRequest, res) => {
    const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const documentQueue = db.verificationCases.filter(
      (d) => d.docType === 'admission' && d.status === 'pending'
    );
    const pendingListings = db.properties.filter((p) => p.approvalStatus === 'pending');
    const allListings = db.properties;
    const suspendedUsers = db.users
      .filter((u) => u.accountStatus !== 'active' || u.id === 'usr-8921')
      .map((u) => {
        const distinctReporters = new Set(
          db.reports
            .filter(
              (r) => r.targetId === u.id && Date.now() - r.createdAtMs <= env.sevenDaysMs
            )
            .map((r) => r.reporterId)
        ).size;
        return {
          id: u.id,
          accountCode: u.displayName,
          reportRatio: `${Math.max(distinctReporters, u.id === 'usr-8921' ? 3 : 0)} / 3 reports`,
          note:
            u.accountStatus === 'suspended'
              ? 'Sessions invalidated automatically. Pending moderator review.'
              : `Account ${u.accountStatus} by moderator.`,
          status: u.accountStatus,
        };
      });

    const users = db.users
      .filter((u) =>
        search
          ? u.displayName.toLowerCase().includes(search) ||
            u.mobile.includes(search) ||
            u.role.includes(search)
          : true
      )
      .map((u) => ({
        id: u.id,
        displayName: u.displayName,
        mobileMasked: maskMobile(u.mobile),
        role: u.role,
        trustLevel: u.trustLevel,
        accountStatus: u.accountStatus,
      }));

    res.json({
      success: true,
      documentQueue,
      pendingListings,
      allListings,
      suspendedUsers,
      reports: db.reports,
      auditLogs: db.adminAuditLogs,
      users,
    });
  });

  router.get('/documents/:id/access', (req: AuthenticatedRequest, res) => {
    const doc = db.verificationCases.find((d) => d.id === req.params.id);
    if (!doc) {
      return sendApiError(res, 404, 'DOCUMENT_NOT_FOUND', 'Verification record not found.');
    }
    db.adminAuditLogs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      adminId: req.user!.displayName.replace('Moderator ', ''),
      action: 'ACCESS_PRIVATE_DOC',
      target: `${doc.originalLabel} (${doc.userId})`,
      reason: 'Moderator verification inspection',
      time: formatTimeNow(),
      timestampIso: new Date().toISOString(),
    });
    save();
    res.json({
      success: true,
      document: {
        id: doc.id,
        studentName: doc.studentName,
        fileName: doc.originalLabel,
        mimeType: doc.mimeType,
        sizeBytes: doc.sizeBytes,
        duplicateIdFlag: doc.duplicateIdFlag,
        createdAt: doc.createdAt,
      },
      auditLogs: db.adminAuditLogs,
    });
  });

  router.get('/documents/:id/file', (req: AuthenticatedRequest, res) => {
    const doc = db.verificationCases.find((d) => d.id === req.params.id);
    if (!doc) {
      return sendApiError(res, 404, 'DOCUMENT_NOT_FOUND', 'Verification record not found.');
    }
    const resolvedFile = path.resolve(PRIVATE_UPLOAD_DIR, path.basename(doc.storedObjectName));
    if (!resolvedFile.startsWith(PRIVATE_UPLOAD_DIR + path.sep) || !fs.existsSync(resolvedFile)) {
      return sendApiError(res, 404, 'FILE_NOT_FOUND', 'Stored verification file not found.');
    }
    db.adminAuditLogs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      adminId: req.user!.displayName.replace('Moderator ', ''),
      action: 'ACCESS_PRIVATE_DOC_FILE',
      target: `${doc.originalLabel} (${doc.userId})`,
      reason: 'Moderator private file stream',
      time: formatTimeNow(),
      timestampIso: new Date().toISOString(),
    });
    save();
    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${doc.originalLabel}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.sendFile(resolvedFile);
  });

  router.post('/documents/:id/decision', (req: AuthenticatedRequest, res) => {
    const doc = db.verificationCases.find((d) => d.id === req.params.id);
    if (!doc) {
      return sendApiError(res, 404, 'DOCUMENT_NOT_FOUND', 'Verification record not found.');
    }
    const decision =
      req.body?.decision === 'approve'
        ? 'approved'
        : req.body?.decision === 'reject'
          ? 'rejected'
          : null;
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    if (!decision) {
      return sendApiError(res, 400, 'VALIDATION_ERROR', 'Decision must be approve or reject.');
    }
    if (decision === 'rejected' && !reason) {
      return sendApiError(res, 400, 'VALIDATION_ERROR', 'Rejection reason is required.');
    }

    doc.status = decision;
    doc.rejectionReason = decision === 'rejected' ? reason : undefined;
    doc.reviewedBy = req.user!.id;
    doc.reviewedAt = new Date().toISOString();

    const student = findUserById(db, doc.userId);
    if (student && decision === 'approved' && student.trustLevel === 'L1') {
      student.trustLevel = 'L2';
      student.l2ApprovedDate = '03 Dec 2026';
      const prof = db.studentProfiles.find((p) => p.userId === student.id);
      if (prof) prof.verificationLevel = 'L2';
    }

    db.notifications.unshift({
      id: `notif-${crypto.randomUUID()}`,
      recipientId: doc.userId,
      type: 'verification',
      title:
        decision === 'approved'
          ? 'Level 2 admission document approved'
          : 'Admission document rejected',
      body:
        decision === 'approved'
          ? 'Your Level 2 trust tier is now active.'
          : `Reason: ${reason}`,
      read: false,
      createdAt: formatClock12h(),
    });

    const adminTag = req.user!.displayName.replace('Moderator ', '');
    db.adminAuditLogs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      adminId: adminTag,
      action: decision === 'approved' ? 'APPROVE_L2_DOC' : 'REJECT_L2_DOC',
      target: doc.studentName,
      reason: decision === 'approved' ? 'Admission proof verified' : reason,
      time: formatTimeNow(),
      timestampIso: new Date().toISOString(),
    });

    save();
    emitToUser(doc.userId, 'notification:new', { unreadCount: 1 });
    res.json({ success: true, auditLogs: db.adminAuditLogs });
  });

  router.post('/listings/:id/decision', (req: AuthenticatedRequest, res) => {
    const prop = db.properties.find((p) => p.id === req.params.id);
    if (!prop) {
      return sendApiError(res, 404, 'LISTING_NOT_FOUND', 'Listing not found.');
    }
    const decision =
      req.body?.decision === 'approve'
        ? 'approved'
        : req.body?.decision === 'reject'
          ? 'rejected'
          : req.body?.decision === 'suspend'
            ? 'suspended'
            : null;
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    if (!decision) {
      return sendApiError(
        res,
        400,
        'VALIDATION_ERROR',
        'Decision must be approve, reject, or suspend.'
      );
    }
    if ((decision === 'rejected' || decision === 'suspended') && !reason) {
      return sendApiError(res, 400, 'VALIDATION_ERROR', 'Reason is required.');
    }

    prop.approvalStatus = decision;
    prop.rejectionReason = decision === 'rejected' || decision === 'suspended' ? reason : undefined;

    const adminTag = req.user!.displayName.replace('Moderator ', '');
    db.adminAuditLogs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      adminId: adminTag,
      action:
        decision === 'approved'
          ? 'APPROVE_LISTING'
          : decision === 'suspended'
            ? 'SUSPEND_LISTING'
            : 'REJECT_LISTING',
      target: prop.title,
      reason: decision === 'approved' ? 'Property details & owner check passed' : reason,
      time: formatTimeNow(),
      timestampIso: new Date().toISOString(),
    });

    db.notifications.unshift({
      id: `notif-${crypto.randomUUID()}`,
      recipientId: prop.ownerId,
      type: 'listing',
      title:
        decision === 'approved'
          ? `${prop.title} is now live`
          : decision === 'suspended'
            ? `${prop.title} has been suspended`
            : `${prop.title} requires changes`,
      body:
        decision === 'approved' ? 'Approved by Campus Connect moderator.' : `Reason: ${reason}`,
      read: false,
      createdAt: formatClock12h(),
    });

    save();
    emitToUser(prop.ownerId, 'notification:new', { unreadCount: 1 });
    res.json({ success: true, listing: prop, auditLogs: db.adminAuditLogs });
  });

  router.post('/users/:id/decision', (req: AuthenticatedRequest, res) => {
    const target = findUserById(db, req.params.id);
    if (!target) {
      return sendApiError(res, 404, 'USER_NOT_FOUND', 'User not found.');
    }
    const decision = req.body?.decision;
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    if (!['restore', 'suspend', 'ban'].includes(decision) || !reason) {
      return sendApiError(
        res,
        400,
        'VALIDATION_ERROR',
        'Decision (restore, suspend, ban) and audit reason are required.'
      );
    }

    if (decision === 'restore') {
      target.accountStatus = 'active';
    } else if (decision === 'suspend') {
      target.accountStatus = 'suspended';
      target.sessionVersion += 1;
      disconnectUserSockets(target.id, reason);
    } else {
      target.accountStatus = 'banned';
      target.sessionVersion += 1;
      disconnectUserSockets(target.id, reason);
    }

    db.reports.forEach((r) => {
      if (r.targetId === target.id) {
        r.status = decision === 'restore' ? 'Resolved' : 'Auto-Suspended';
      }
    });

    const adminTag = req.user!.displayName.replace('Moderator ', '');
    db.adminAuditLogs.unshift({
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      adminId: adminTag,
      action:
        decision === 'restore'
          ? 'RESTORE_ACCOUNT'
          : decision === 'suspend'
            ? 'SUSPEND_ACCOUNT'
            : 'BAN_ACCOUNT',
      target: target.displayName,
      reason,
      time: formatTimeNow(),
      timestampIso: new Date().toISOString(),
    });

    save();
    res.json({ success: true, user: target, auditLogs: db.adminAuditLogs });
  });

  return router;
}
