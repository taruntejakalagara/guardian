import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import config from '../config/env';

// ─── EXTEND EXPRESS REQUEST ──────────────────────────────────────────────────
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

// ─── TOKEN PAYLOAD SHAPE ─────────────────────────────────────────────────────
interface TokenPayload {
  userId: string;
  email: string;
  iat: number;
  exp: number;
}

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization header' });
    return;
  }

  const token = header.slice(7); // strip "Bearer "

  try {
    const payload = jwt.verify(token, config.jwt.secret) as TokenPayload;
    req.userId = payload.userId;
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: 'Token expired. Please refresh.' });
    } else if (err instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: 'Invalid token.' });
    } else {
      res.status(500).json({ error: 'Auth check failed.' });
    }
  }
}
