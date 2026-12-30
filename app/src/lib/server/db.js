import pg from 'pg';

export const isDbConfigured = () => Boolean(process.env.DATABASE_URL);

// Reuse one pool across hot reloads in development.
function pool() {
  if (!globalThis.__parikshaPool) {
    const created = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === 'require' ? true : undefined,
      max: 10,
      connectionTimeoutMillis: 8000,
    });
    created.on('error', (err) => console.error('Idle Postgres client error:', err.message));
    globalThis.__parikshaPool = created;
  }
  return globalThis.__parikshaPool;
}

export const query = (text, params) => pool().query(text, params);

export async function transaction(fn) {
  const client = await pool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
