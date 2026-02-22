import { Pool } from 'pg';
import config from '../config/env';

// ─── CONNECTION POOL ─────────────────────────────────────────────────────────
const pool = new Pool({
  host: config.db.host,
  port: config.db.port,
  database: config.db.name,
  user: config.db.user,
  password: config.db.password,
  max: 20,                  // max concurrent connections
  idleTimeoutMillis: 30000, // close idle clients after 30s
  connectionTimeoutMillis: 5000, // fail fast if pool is exhausted
});

// ─── POOL EVENT LOGGING ──────────────────────────────────────────────────────
pool.on('error', (err) => {
  console.error('[DB] Unexpected error on idle client:', err);
  process.exit(1);
});

pool.on('connect', () => {
  if (config.nodeEnv === 'development') {
    console.log('[DB] New client connected to pool');
  }
});

// ─── HEALTH CHECK ────────────────────────────────────────────────────────────
export async function dbHealthCheck(): Promise<boolean> {
  try {
    const result = await pool.query('SELECT 1 AS check');
    return result.rows[0].check === 1;
  } catch {
    return false;
  }
}

export default pool;
