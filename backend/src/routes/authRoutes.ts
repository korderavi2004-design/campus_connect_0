import crypto from 'node:crypto';
import { Router, type RequestHandler } from 'express';
import { sendApiError, signJwt, type AuthenticatedRequest } from '../middlewares/auth.js';
import { env } from '../config/env.js';
import { rateLimitByIp } from '../middlewares/rateLimit.js';
import { issueOtpChallenge, verifyOtpChallenge } from '../services/otpService.js';
import { computeInitials, findUserById, maskMobile, normalizeIndianMobile } from '../repositories/store.js';
import type { AppContext } from '../types/context.js';
import type { StudentProfileRecord, UserRole } from '../types/index.js';

export function createAuthRouter(ctx: AppContext, authenticate: RequestHandler): Router {
  const router = Router();
  const { db, save, disconnectUserSockets } = ctx;

  router.post(
    '/otp/request',
    rateLimitByIp('otp-req', 15, 60 * 60 * 1000),
    (req, res, next) => {
      try {
        const rawMobile = typeof req.body?.mobile === 'string' ? req.body.mobile : '';
        const mobile = normalizeIndianMobile(rawMobile);
        if (!mobile) {
          return sendApiError(
            res,
            400,
            'VALIDATION_ERROR',
            'Enter a valid 10-digit Indian mobile number.'
          );
        }

        const { otpCode } = issueOtpChallenge(db, mobile, 'mobile_login');
        save();

        return res.json({
          success: true,
          mobileMasked: maskMobile(mobile),
          expiresInSeconds: 300,
          resendCooldownSeconds: 30,
          devMockOtp: env.enableDemoOtp ? otpCode : undefined,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post('/otp/verify', (req, res, next) => {
    try {
      const rawMobile = typeof req.body?.mobile === 'string' ? req.body.mobile : '';
      const otpInput = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
      const requestedRole: UserRole = req.body?.role === 'owner' ? 'owner' : 'student';

      const mobile = normalizeIndianMobile(rawMobile);
      if (!mobile || !/^\d{6}$/.test(otpInput)) {
        return sendApiError(
          res,
          400,
          'VALIDATION_ERROR',
          'Valid mobile number and 6-digit OTP are required.'
        );
      }

      verifyOtpChallenge(db, mobile, 'mobile_login', otpInput, save);

      let user = db.users.find((u) => u.mobile === mobile);
      if (!user) {
        const newId = `usr-${crypto.randomUUID().slice(0, 8)}`;
        const defaultName = requestedRole === 'owner' ? 'New Property Owner' : 'New Student';
        user = {
          id: newId,
          mobile,
          role: requestedRole,
          trustLevel: 'L1',
          accountStatus: 'active',
          sessionVersion: 1,
          displayName: defaultName,
          initials: computeInitials(defaultName),
          ownerVerified: false,
          createdAt: new Date().toISOString(),
        };
        db.users.push(user);

        if (requestedRole === 'student') {
          const newProfile: StudentProfileRecord = {
            userId: newId,
            displayName: defaultName,
            college: 'MIT-WPU Pune',
            branch: '',
            year: 'Year 1 (Incoming)',
            preferredCity: 'Pune',
            preferredArea: '',
            budgetMin: null,
            budgetMax: null,
            sleepSchedule: '',
            foodPreference: '',
            bio: 'Recently joined Campus Connect. Complete verification to unlock roommate matching.',
            avatar: '',
            verificationLevel: 'L1',
            highlights: [],
            tags: ['city'],
          };
          db.studentProfiles.push(newProfile);
        }
      }

      if (user.accountStatus !== 'active') {
        save();
        return sendApiError(
          res,
          403,
          'ACCOUNT_SUSPENDED',
          `This account is currently ${user.accountStatus}. Contact moderation support.`
        );
      }

      save();
      const token = signJwt(user);
      return res.json({
        success: true,
        accessToken: token,
        user,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/demo-login', (req, res) => {
    const targetKey = typeof req.body?.persona === 'string' ? req.body.persona : 'student-l2';
    const map: Record<string, string> = {
      'student-l2': 'usr-aarav',
      'student-l1': 'usr-kabir',
      owner: 'usr-rajesh',
      admin: 'usr-admin',
    };
    const userId = map[targetKey] || 'usr-aarav';
    const user = findUserById(db, userId);
    if (!user) {
      return sendApiError(res, 404, 'USER_NOT_FOUND', 'Persona not found.');
    }
    if (user.accountStatus !== 'active') {
      return sendApiError(res, 403, 'ACCOUNT_SUSPENDED', 'Account is suspended.');
    }
    const token = signJwt(user);
    return res.json({
      success: true,
      accessToken: token,
      user,
    });
  });

  router.post('/logout', authenticate, (req: AuthenticatedRequest, res) => {
    if (req.user) {
      req.user.sessionVersion += 1;
      save();
      disconnectUserSockets(req.user.id, 'Logged out');
    }
    res.json({ success: true });
  });

  router.get('/me', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const profile = db.studentProfiles.find((p) => p.userId === user.id) || null;
    res.json({ success: true, user, profile });
  });

  return router;
}
