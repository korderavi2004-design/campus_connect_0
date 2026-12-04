import crypto from 'node:crypto';
import { hashOtp, verifyOtpHash } from '../middlewares/auth.js';
import { env } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.js';
import type { DatabaseSchema, OtpChallengeRecord } from '../types/index.js';

export function issueOtpChallenge(
  db: DatabaseSchema,
  target: string,
  purpose: OtpChallengeRecord['purpose'],
  now = Date.now()
): { otpCode: string; challenge: OtpChallengeRecord } {
  let challenge = db.otpChallenges.find((c) => c.target === target && c.purpose === purpose);

  if (challenge) {
    if (now - challenge.lastSentAt < env.otpResendGapMs) {
      const waitSec = Math.ceil((env.otpResendGapMs - (now - challenge.lastSentAt)) / 1000);
      throw new AppError(
        429,
        'OTP_RESEND_COOLDOWN',
        `Please wait ${waitSec}s before requesting another OTP.`
      );
    }
    const recentSends = challenge.hourlySendTimestamps.filter((t) => now - t < 60 * 60 * 1000);
    if (recentSends.length >= env.otpMaxResendsPerHour) {
      throw new AppError(429, 'OTP_HOURLY_LIMIT', 'Maximum 5 OTP requests per hour reached.');
    }
    challenge.hourlySendTimestamps = recentSends;
  }

  const otpCode = String(crypto.randomInt(100000, 999999));
  const salt = crypto.randomBytes(16).toString('hex');
  const otpHash = hashOtp(otpCode, salt);

  if (!challenge) {
    challenge = {
      id: `otp-${crypto.randomUUID()}`,
      target,
      purpose,
      otpHash,
      salt,
      expiresAt: now + env.otpTtlMs,
      attempts: 0,
      lockedUntil: null,
      lastSentAt: now,
      hourlySendTimestamps: [now],
    };
    db.otpChallenges.push(challenge);
  } else {
    challenge.otpHash = otpHash;
    challenge.salt = salt;
    challenge.expiresAt = now + env.otpTtlMs;
    challenge.attempts = 0;
    challenge.lockedUntil = null;
    challenge.lastSentAt = now;
    challenge.hourlySendTimestamps.push(now);
  }

  return { otpCode, challenge };
}

export function verifyOtpChallenge(
  db: DatabaseSchema,
  target: string,
  purpose: OtpChallengeRecord['purpose'],
  otpInput: string,
  save: () => void,
  now = Date.now()
): void {
  const challenge = db.otpChallenges.find((c) => c.target === target && c.purpose === purpose);
  if (!challenge) {
    throw new AppError(400, 'OTP_NOT_REQUESTED', 'Request a 6-digit OTP first.');
  }

  if (challenge.lockedUntil && now < challenge.lockedUntil) {
    throw new AppError(
      429,
      'OTP_LOCKED',
      'OTP locked after 5 incorrect attempts. Request a new code after cooldown.'
    );
  }

  if (now > challenge.expiresAt) {
    throw new AppError(400, 'OTP_EXPIRED', 'OTP has expired. Please request a new code.');
  }

  const valid = verifyOtpHash(otpInput, challenge.salt, challenge.otpHash);
  if (!valid) {
    challenge.attempts += 1;
    if (challenge.attempts >= env.otpMaxAttempts) {
      challenge.lockedUntil = now + env.otpLockMs;
    }
    save();
    const remaining = Math.max(0, env.otpMaxAttempts - challenge.attempts);
    throw new AppError(
      401,
      'INVALID_OTP',
      remaining > 0
        ? `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining before lock.`
        : 'Account OTP locked after 5 incorrect attempts.'
    );
  }

  db.otpChallenges = db.otpChallenges.filter((c) => c.id !== challenge.id);
}
