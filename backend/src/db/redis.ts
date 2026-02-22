import { createClient } from 'redis';
import config from '../config/env';

// ─── CREATE & CONNECT ────────────────────────────────────────────────────────
// Single instance for the lifetime of the process.  All controllers import
// this same client — no connection-per-request overhead.
const redisClient = createClient({ url: config.redisUrl });

// Connect immediately on module load.  The `redis` v4 client requires an
// explicit .connect() call unlike v3.
redisClient.connect().catch((err: Error) => {
  // Log but do NOT crash.  Redis is a performance layer; the app degrades
  // gracefully to hitting Postgres on every request if Redis is down.
  console.error('[Redis] Failed to connect:', err.message);
});

// Surface connection errors without crashing
redisClient.on('error', (err: Error) => {
  console.error('[Redis] Connection error:', err.message);
});

redisClient.on('connect', () => {
  console.log('[Redis] Connected successfully');
});

export default redisClient;
