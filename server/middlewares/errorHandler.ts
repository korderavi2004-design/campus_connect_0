import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { sendApiError } from '../auth.ts';
import { logEvent } from '../config/logger.ts';

export class AppError extends Error {
  status: number;
  code: string;
  details: string[];

  constructor(status: number, code: string, message: string, details: string[] = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return sendApiError(res, err.status, err.code, err.message, err.details);
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendApiError(
        res,
        400,
        'FILE_TOO_LARGE',
        'File exceeds the maximum allowed size of 5 MB.'
      );
    }
    return sendApiError(res, 400, 'UPLOAD_ERROR', err.message);
  }

  if (err instanceof SyntaxError && 'body' in err) {
    return sendApiError(res, 400, 'INVALID_JSON', 'Malformed JSON request body.');
  }

  logEvent('error', 'Unhandled server error', {
    method: req.method,
    path: req.path,
    error: err instanceof Error ? err.message : 'Unknown error',
  });

  return sendApiError(res, 500, 'INTERNAL_ERROR', 'An unexpected server error occurred.');
}
