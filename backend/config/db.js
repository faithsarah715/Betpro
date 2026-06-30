import 'dotenv/config';
import mysql from 'mysql2/promise';

/* ─────────────────────────────────────────────────────────────────────
 * dotenv MUST be imported before mysql2 so that process.env.DB_* are
 * populated when createPool() runs. This matters when db.js is loaded
 * directly by a script (e.g. node config/db.js) rather than through
 * server.js which also imports dotenv first.
 *
 * Connection pool
 *
 * mysql2 pools automatically:
 *   • Reconnect when an idle connection drops
 *   • Queue new queries while all connections are busy (waitForConnections)
 *
 * enableKeepAlive / keepAliveInitialDelay send TCP keepalive packets so
 * idle connections are not silently killed by firewalls or load
 * balancers that have aggressive idle-connection timeouts.
 *
 * multipleStatements is intentionally NOT enabled — it would allow an
 * injected semicolon to chain a second statement even with parameterised
 * queries (defence-in-depth).
 * ───────────────────────────────────────────────────────────────────*/
export const pool = mysql.createPool({
  host:     process.env.DB_HOST     || '127.0.0.1',
  user:     process.env.DB_USER     || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME,

  waitForConnections:    true,
  connectionLimit:       10,
  queueLimit:            0,
  connectTimeout:        10_000,
  enableKeepAlive:       true,
  keepAliveInitialDelay: 10_000,
});

/* Verify connectivity at startup — logs a clear message either way */
pool.getConnection()
  .then(conn => {
    conn.release();
    console.log(`✅ Connected to MySQL database "${process.env.DB_NAME}" on ${process.env.DB_HOST}`);
  })
  .catch(err => {
    console.error('❌ Database connection failed:', err.message);
    console.error('   Host:', process.env.DB_HOST || '(undefined — check .env)');
    console.error('   User:', process.env.DB_USER || '(undefined — check .env)');
    console.error('   DB:  ', process.env.DB_NAME || '(undefined — check .env)');
    console.error('   Tip:  Use DB_HOST=127.0.0.1 not localhost on Windows/XAMPP');
  });

/* ── query() — thin wrapper that normalises the mysql2 result ──────
 * Returns { rows: [], rowCount: 0 } for every query type so callers
 * never have to special-case INSERT / UPDATE / SELECT differently.
 * ───────────────────────────────────────────────────────────────────*/
export async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return {
    rows:     Array.isArray(rows) ? rows : [],
    rowCount: Array.isArray(rows) ? rows.length : 0,
  };
}

/* ── withTransaction() — run fn(conn) atomically ───────────────────
 * Automatically commits on success, rolls back on any thrown error,
 * and always releases the connection back to the pool.
 * ───────────────────────────────────────────────────────────────────*/
export async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export default pool;
