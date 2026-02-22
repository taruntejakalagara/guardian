import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import pool from '../db/pool';
import config from '../config/env';
import { AppError } from '../middleware/errorHandler';

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function generateAccessToken(userId: string, email: string): string {
  return jwt.sign({ userId, email }, config.jwt.secret, {
    expiresIn: config.jwt.accessExpiresIn as SignOptions['expiresIn'],
  });
}

function generateRefreshToken(): string {
  return uuidv4();
}

function parseExpiresIn(value: string): number {
  // Convert "7d" → milliseconds
  const match = value.match(/^(\d+)([smhd])$/);
  if (!match) return 7 * 24 * 60 * 60 * 1000; // default 7 days
  const [, num, unit] = match;
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return parseInt(num, 10) * multipliers[unit];
}

// ─── REGISTER ────────────────────────────────────────────────────────────────
export async function register(req: Request, res: Response): Promise<void> {
  const { email, password, name } = req.body;

  if (!email || !password || !name) {
    throw new AppError('email, password, and name are required', 400);
  }

  if (password.length < 8) {
    throw new AppError('Password must be at least 8 characters', 400);
  }

  const hash = await bcrypt.hash(password, 12);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Insert user
    const userResult = await client.query(
      `INSERT INTO users (email, password_hash, name)
       VALUES ($1, $2, $3)
       RETURNING user_id, email, name, created_at`,
      [email.toLowerCase(), hash, name]
    );
    const user = userResult.rows[0];

    // Create refresh token
    const refreshToken = generateRefreshToken();
    const expiresAt = new Date(Date.now() + parseExpiresIn(config.jwt.refreshExpiresIn));

    await client.query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at)
       VALUES ($1, $2, $3)`,
      [user.user_id, refreshToken, expiresAt]
    );

    await client.query('COMMIT');

    const accessToken = generateAccessToken(user.user_id, user.email);

    res.status(201).json({
      user: {
        id: user.user_id,
        email: user.email,
        name: user.name,
      },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// ─── LOGIN ───────────────────────────────────────────────────────────────────
export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('email and password are required', 400);
  }

  const result = await pool.query(
    'SELECT user_id, email, password_hash, name FROM users WHERE email = $1',
    [email.toLowerCase()]
  );

  if (result.rows.length === 0) {
    throw new AppError('Invalid email or password', 401);
  }

  const user = result.rows[0];
  const match = await bcrypt.compare(password, user.password_hash);

  if (!match) {
    throw new AppError('Invalid email or password', 401);
  }

  // Create refresh token
  const refreshToken = generateRefreshToken();
  const expiresAt = new Date(Date.now() + parseExpiresIn(config.jwt.refreshExpiresIn));

  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token, expires_at)
     VALUES ($1, $2, $3)`,
    [user.user_id, refreshToken, expiresAt]
  );

  const accessToken = generateAccessToken(user.user_id, user.email);

  res.status(200).json({
    user: {
      id: user.user_id,
      email: user.email,
      name: user.name,
    },
    accessToken,
    refreshToken,
  });
}

// ─── REFRESH TOKEN ───────────────────────────────────────────────────────────
export async function refreshToken(req: Request, res: Response): Promise<void> {
  const { refreshToken: token } = req.body;

  if (!token) {
    throw new AppError('refreshToken is required', 400);
  }

  // Look up the token
  const result = await pool.query(
    `SELECT rt.token_id, rt.user_id, rt.expires_at, rt.revoked,
            u.email
     FROM refresh_tokens rt
     JOIN users u ON rt.user_id = u.user_id
     WHERE rt.token = $1`,
    [token]
  );

  if (result.rows.length === 0) {
    throw new AppError('Invalid refresh token', 401);
  }

  const row = result.rows[0];

  if (row.revoked) {
    throw new AppError('Token has been revoked', 401);
  }

  if (new Date(row.expires_at) < new Date()) {
    throw new AppError('Refresh token expired', 401);
  }

  // Revoke old token
  await pool.query(
    'UPDATE refresh_tokens SET revoked = TRUE WHERE token_id = $1',
    [row.token_id]
  );

  // Issue new refresh token
  const newRefreshToken = generateRefreshToken();
  const expiresAt = new Date(Date.now() + parseExpiresIn(config.jwt.refreshExpiresIn));

  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token, expires_at)
     VALUES ($1, $2, $3)`,
    [row.user_id, newRefreshToken, expiresAt]
  );

  const accessToken = generateAccessToken(row.user_id, row.email);

  res.status(200).json({
    accessToken,
    refreshToken: newRefreshToken,
  });
}
