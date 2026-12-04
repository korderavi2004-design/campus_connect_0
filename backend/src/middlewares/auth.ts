import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { logEvent } from '../config/logger.js';
import type { TrustLevel, UserRecord, UserRole } from '../types/index.js';

function resolveSecret(envName: string): string {
  const raw = process.env[envName]?.trim();
  if (raw && raw.length >= 16) {
    return raw;
  }
  if (process.env.NODE_ENV === 'production') {
    logEvent(
      'warn',
      `${envName} is not set (>=16 chars); using ephemeral runtime key. Set ${envName} in environment variables so sessions persist across restarts.`
    );
  }
  return crypto.randomBytes(32).toString('hex');
}

const JWT_SECRET = resolveSecret('JWT_SECRET');
const ID_HMAC_KEY = resolveSecret('ID_HMAC_KEY');

const TRUST_RANK: Record<TrustLevel, number> = {
  L1: 1,
  L2: 2,
  L3: 3,
};

export interface JwtPayload {
  sub: string;
  role: UserRole;
  sessionVersion: number;
  iat: number;
  exp: number;
  iss: string;
}

export interface AuthenticatedRequest extends Request {
  user?: UserRecord;
  jwt?: JwtPayload;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  return Buffer.from(padded, 'base64').toString('utf8');
}

export function signJwt(user: UserRecord, expiresInSeconds = 3600 * 6): string {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload: JwtPayload = {
    sub: user.id,
    role: user.role,
    sessionVersion: user.sessionVersion,
    iat: now,
    exp: now + expiresInSeconds,
    iss: 'campus-connect',
  };
  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const data = `${encodedHeader}.${encodedPayload}`;
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(data)
    .digest();
  return `${data}.${base64UrlEncode(signature)}`;
}

export function verifyJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [encodedHeader, encodedPayload, encodedSig] = parts;
    const data = `${encodedHeader}.${encodedPayload}`;
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', JWT_SECRET).update(data).digest()
    );
    const sigBuf = Buffer.from(encodedSig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

    const payload = JSON.parse(base64UrlDecode(encodedPayload)) as JwtPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!payload.sub || payload.iss !== 'campus-connect' || payload.exp < now) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function hashOtp(otp: string, salt: string): string {
  return crypto.createHmac('sha256', salt).update(otp).digest('hex');
}

export function verifyOtpHash(otp: string, salt: string, expectedHash: string): boolean {
  const actual = hashOtp(otp, salt);
  const aBuf = Buffer.from(actual);
  const bBuf = Buffer.from(expectedHash);
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function hmacIdFingerprint(rawIdNumber: string): string {
  const normalized = rawIdNumber.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  return crypto.createHmac('sha256', ID_HMAC_KEY).update(normalized).digest('hex');
}

export function sendApiError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details: string[] = []
) {
  return res.status(status).json({
    success: false,
    error: {
      code,
      message,
      details,
    },
  });
}

export function createAuthMiddleware(getUserById: (id: string) => UserRecord | undefined) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice('Bearer '.length).trim()
        : '';

    if (!token) {
      return sendApiError(res, 401, 'UNAUTHENTICATED', 'Authentication token is required.');
    }

    const payload = verifyJwt(token);
    if (!payload) {
      return sendApiError(res, 401, 'INVALID_TOKEN', 'Session expired or token invalid.');
    }

    const user = getUserById(payload.sub);
    if (!user) {
      return sendApiError(res, 401, 'USER_NOT_FOUND', 'Account no longer exists.');
    }

    if (user.sessionVersion !== payload.sessionVersion) {
      return sendApiError(
        res,
        401,
        'SESSION_REVOKED',
        'Session has been invalidated. Please sign in again.'
      );
    }

    if (user.accountStatus !== 'active') {
      return sendApiError(
        res,
        403,
        'ACCOUNT_SUSPENDED',
        `Account is currently ${user.accountStatus}.`
      );
    }

    req.user = user;
    req.jwt = payload;
    next();
  };
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return sendApiError(res, 401, 'UNAUTHENTICATED', 'Authentication is required.');
    }
    if (!roles.includes(req.user.role)) {
      return sendApiError(
        res,
        403,
        'FORBIDDEN_ROLE',
        'You do not have permission to perform this action.'
      );
    }
    next();
  };
}

export function requireTrust(minLevel: TrustLevel) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return sendApiError(res, 401, 'UNAUTHENTICATED', 'Authentication is required.');
    }
    if (req.user.role !== 'student') {
      return sendApiError(res, 403, 'STUDENT_ROLE_REQUIRED', 'Student account required.');
    }
    if (TRUST_RANK[req.user.trustLevel] < TRUST_RANK[minLevel]) {
      return sendApiError(
        res,
        403,
        'TRUST_LEVEL_REQUIRED',
        `Level ${minLevel.slice(1)} verification is required.`
      );
    }
    next();
  };
}
