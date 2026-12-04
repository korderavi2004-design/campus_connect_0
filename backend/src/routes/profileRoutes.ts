import { Router, type RequestHandler } from 'express';
import { requireRole, sendApiError, type AuthenticatedRequest } from '../middlewares/auth.js';
import { computeInitials } from '../repositories/store.js';
import type { AppContext } from '../types/context.js';
import type { StudentProfileRecord } from '../types/index.js';

export function createProfileRouter(ctx: AppContext, authenticate: RequestHandler): Router {
  const router = Router();
  const { db, save } = ctx;

  router.get('/', authenticate, (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const profile = db.studentProfiles.find((p) => p.userId === user.id) || null;
    res.json({ success: true, user, profile });
  });

  router.put('/', authenticate, requireRole('student'), (req: AuthenticatedRequest, res) => {
    const user = req.user!;
    const profile = db.studentProfiles.find((p) => p.userId === user.id);
    if (!profile) {
      return sendApiError(res, 404, 'PROFILE_NOT_FOUND', 'Student profile not found.');
    }

    const body = req.body || {};
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 80)
        : profile.displayName;
    const college =
      typeof body.college === 'string' ? body.college.trim().slice(0, 100) : profile.college;
    const branch =
      typeof body.branch === 'string' ? body.branch.trim().slice(0, 80) : profile.branch;
    const year = typeof body.year === 'string' ? body.year.trim().slice(0, 40) : profile.year;
    const preferredCity =
      typeof body.preferredCity === 'string'
        ? body.preferredCity.trim().slice(0, 60)
        : profile.preferredCity;
    const preferredArea =
      typeof body.preferredArea === 'string'
        ? body.preferredArea.trim().slice(0, 80)
        : profile.preferredArea;

    const budgetMin =
      body.budgetMin === null || body.budgetMin === ''
        ? null
        : Number.isFinite(Number(body.budgetMin))
          ? Math.max(0, Number(body.budgetMin))
          : profile.budgetMin;
    const budgetMax =
      body.budgetMax === null || body.budgetMax === ''
        ? null
        : Number.isFinite(Number(body.budgetMax))
          ? Math.max(0, Number(body.budgetMax))
          : profile.budgetMax;

    if (budgetMin !== null && budgetMax !== null && budgetMin > budgetMax) {
      return sendApiError(
        res,
        400,
        'VALIDATION_ERROR',
        'Minimum budget cannot exceed maximum budget.'
      );
    }

    profile.displayName = displayName;
    profile.college = college;
    profile.branch = branch;
    profile.year = year;
    profile.preferredCity = preferredCity;
    profile.preferredArea = preferredArea;
    profile.budgetMin = budgetMin;
    profile.budgetMax = budgetMax;
    if (typeof body.sleepSchedule === 'string') {
      profile.sleepSchedule = body.sleepSchedule as StudentProfileRecord['sleepSchedule'];
    }
    if (typeof body.foodPreference === 'string') {
      profile.foodPreference = body.foodPreference as StudentProfileRecord['foodPreference'];
    }

    user.displayName = displayName;
    user.initials = computeInitials(displayName);
    save();

    res.json({ success: true, user, profile });
  });

  return router;
}
