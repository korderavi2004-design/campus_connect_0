import type { NextFunction, Request, Response } from 'express';
import { sendApiError } from '../auth.ts';

const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= limit) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}

export function clearRateLimits(): void {
  rateBuckets.clear();
}

export function rateLimitByIp(prefix: string, limit: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${prefix}:${req.ip || 'unknown'}`;
    if (!checkRateLimit(key, limit, windowMs)) {
      return sendApiError(res, 429, 'RATE_LIMITED', 'Too many requests. Please try again later.');
    }
    next();
  };
}
