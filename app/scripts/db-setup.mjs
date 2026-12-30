import { readFile } from 'node:fs/promises';
import pg from 'pg';

try { process.loadEnvFile('.env.local'); } catch { /* use the shell environment */ }

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set. Copy env.example to .env.local and fill it in.');
  process.exit(1);
}

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'require' ? true : undefined,
});
try {
  await client.connect();
  await client.query(await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  console.log('Database tables are ready.');
} catch (err) {
  console.error('Database setup failed:', err.message);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
