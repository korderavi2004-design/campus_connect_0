import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router, type RequestHandler } from 'express';
import multer from 'multer';
import { hmacIdFingerprint, requireRole, sendApiError, type AuthenticatedRequest } from '../middlewares/auth.js';
import { env } from '../config/env.js';
import { upload, verifyFileSignature } from '../middlewares/upload.js';
import { issueOtpChallenge, verifyOtpChallenge } from '../services/otpService.js';
import { formatClock12h, maskMobile, PRIVATE_UPLOAD_DIR } from '../repositories/store.js';
import type { AppContext } from '../types/context.js';

export function createVerificationRouter(ctx: AppContext, authenticate: RequestHandler): Router {
  const router = Router();
  const { db, save } = ctx;

  router.get('/', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const docs = db.verificationCases
      .filter((d) => d.userId === user.id)
      .map((d) => ({
        id: d.id,
        fileName: d.originalLabel,
        docType: d.docType,
        status:
          d.status === 'approved'
            ? 'Approved'
            : d.status === 'rejected'
              ? 'Rejected'
              : d.status === 'private'
                ? 'Private'
                : 'Pending review',
        rejectionReason: d.rejectionReason,
        icon: d.docType === 'gov_id' ? 'badge' : 'description',
      }));

    res.json({
      success: true,
      trustLevel: user.trustLevel,
      phoneMasked: maskMobile(user.mobile),
      l2ApprovedDate: user.l2ApprovedDate || null,
      collegeEmail: user.collegeEmail || null,
      documents: docs,
    });
  });

  router.post(
    '/upload',
    authenticate,
    requireRole('student'),
    (req: AuthenticatedRequest, res) => {
      upload.single('file')(req, res, (err) => {
        if (err) {
          if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
            return sendApiError(
              res,
              400,
              'FILE_TOO_LARGE',
              'File exceeds the 5 MB maximum upload limit.'
            );
          }
          return sendApiError(res, 400, 'UPLOAD_ERROR', 'Unable to process uploaded file.');
        }

        const file = req.file;
        if (!file) {
          return sendApiError(res, 400, 'VALIDATION_ERROR', 'Please select a JPG, PNG, or PDF file.');
        }

        const ext = path.extname(file.originalname).toLowerCase();
        const allowedExts = ['.jpg', '.jpeg', '.png', '.pdf'];
        const allowedMimes = ['image/jpeg', 'image/png', 'application/pdf'];
        if (!allowedExts.includes(ext) || !allowedMimes.includes(file.mimetype)) {
          return sendApiError(
            res,
            400,
            'UNSUPPORTED_FILE_TYPE',
            'Only JPG, PNG, and PDF files up to 5 MB are accepted.'
          );
        }

        if (!verifyFileSignature(file.buffer, ext)) {
          return sendApiError(
            res,
            400,
            'INVALID_FILE_SIGNATURE',
            'File contents do not match an accepted JPG, PNG, or PDF signature.'
          );
        }

        const safeObjectName = `${crypto.randomUUID()}${ext}`;
        const resolvedDest = path.resolve(PRIVATE_UPLOAD_DIR, safeObjectName);
        if (!resolvedDest.startsWith(PRIVATE_UPLOAD_DIR + path.sep)) {
          return sendApiError(res, 400, 'INVALID_PATH', 'Invalid destination path.');
        }
        fs.mkdirSync(PRIVATE_UPLOAD_DIR, { recursive: true });
        fs.writeFileSync(resolvedDest, file.buffer);

        const user = req.user!;
        const profile = db.studentProfiles.find((p) => p.userId === user.id);
        const docType =
          req.body?.docType === 'gov_id'
            ? 'gov_id'
            : req.body?.docType === 'selfie'
              ? 'selfie'
              : 'admission';
        const rawIdNumber =
          typeof req.body?.govIdNumber === 'string' ? req.body.govIdNumber.trim() : '';

        let idFingerprintHmac: string | undefined;
        let duplicateIdFlag = false;
        if (docType === 'gov_id' && rawIdNumber) {
          idFingerprintHmac = hmacIdFingerprint(rawIdNumber);
          duplicateIdFlag = db.verificationCases.some(
            (v) => v.userId !== user.id && v.idFingerprintHmac === idFingerprintHmac
          );
        }

        const safeDisplayName = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');

        const newDoc = {
          id: `ver-${crypto.randomUUID().slice(0, 8)}`,
          userId: user.id,
          studentName: `${user.displayName} · ${profile?.branch || 'Student'} ${profile?.year || ''}`.trim(),
          courseLabel: `${profile?.branch || 'Student'} ${profile?.year || ''}`.trim(),
          docType: docType as 'gov_id' | 'selfie' | 'admission',
          originalLabel: safeDisplayName,
          storedObjectName: safeObjectName,
          mimeType: file.mimetype,
          sizeBytes: file.size,
          idFingerprintHmac,
          duplicateIdFlag,
          status: docType === 'admission' ? ('pending' as const) : ('private' as const),
          createdAt: new Date().toISOString(),
        };

        db.verificationCases.unshift(newDoc);
        save();

        return res.status(201).json({
          success: true,
          document: {
            id: newDoc.id,
            fileName: newDoc.originalLabel,
            duplicateIdFlag: newDoc.duplicateIdFlag,
            status: newDoc.status === 'pending' ? 'Pending review' : 'Private',
            icon: newDoc.docType === 'gov_id' ? 'badge' : 'description',
          },
        });
      });
    }
  );

  router.post(
    '/college-email/request-otp',
    authenticate,
    requireRole('student'),
    (req: AuthenticatedRequest, res, next) => {
      try {
        const user = req.user!;
        const email =
          typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        if (!/^[^\s@]+@[^\s@]+\.(edu\.in|ac\.in|edu)$/i.test(email)) {
          return sendApiError(
            res,
            400,
            'VALIDATION_ERROR',
            'Enter a valid official college email ending in .edu.in, .ac.in, or .edu.'
          );
        }

        const { otpCode } = issueOtpChallenge(db, `${user.id}:${email}`, 'college_email');
        save();

        return res.json({
          success: true,
          email,
          expiresInSeconds: 300,
          resendCooldownSeconds: 30,
          devMockOtp: env.enableDemoOtp ? otpCode : undefined,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/college-email/verify-otp',
    authenticate,
    requireRole('student'),
    (req: AuthenticatedRequest, res, next) => {
      try {
        const user = req.user!;
        const email =
          typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';

        verifyOtpChallenge(db, `${user.id}:${email}`, 'college_email', otp, save);

        user.collegeEmail = email;
        user.trustLevel = 'L3';
        const profile = db.studentProfiles.find((p) => p.userId === user.id);
        if (profile) profile.verificationLevel = 'L3';

        db.notifications.unshift({
          id: `notif-${crypto.randomUUID()}`,
          recipientId: user.id,
          type: 'verification',
          title: 'Level 3 Verified Student unlocked',
          body: `Your college email (${email}) is verified.`,
          read: false,
          createdAt: formatClock12h(),
        });
        save();

        res.json({ success: true, user });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
