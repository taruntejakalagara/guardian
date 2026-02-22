import { Request, Response, NextFunction } from 'express';
import config from '../config/env';

// ─── CUSTOM ERROR CLASS ──────────────────────────────────────────────────────
export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }
}

// ─── GLOBAL ERROR HANDLER ────────────────────────────────────────────────────
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Log full stack in dev
  if (config.nodeEnv === 'development') {
    console.error('[ERROR]', err);
  }

  // Known app errors
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
    });
    return;
  }

  // PostgreSQL unique violation (e.g. duplicate email)
  if ('code' in err && (err as any).code === '23505') {
    res.status(409).json({ error: 'A record with that value already exists.' });
    return;
  }

  // Fallback
  res.status(500).json({
    error: config.nodeEnv === 'production' ? 'Internal server error' : err.message,
  });
}

// ─── 404 HANDLER ─────────────────────────────────────────────────────────────
export function notFound(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Route not found' });
}
