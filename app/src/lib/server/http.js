import { currentUserId } from './auth';
import { isDbConfigured, query } from './db';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Wraps a handler so errors become JSON and internal details stay in the log.
export function handler(fn, { auth = true, db = true } = {}) {
  return async (request, context) => {
    try {
      if (db && !isDbConfigured()) {
        throw new HttpError(503, 'The database is not set up yet. Set DATABASE_URL and run npm run db:setup.');
      }
      const userId = auth ? await currentUserId() : null;
      if (auth && !userId) throw new HttpError(401, 'Sign in to continue.');
      const result = await fn(request, userId, context);
      return result instanceof Response ? result : Response.json(result);
    } catch (err) {
      if (err instanceof HttpError) return Response.json({ error: err.message }, { status: err.status });
      console.error(`${request.method} ${new URL(request.url).pathname} failed:`, err);
      return Response.json({ error: 'Something went wrong on the server. Try again.' }, { status: 500 });
    }
  };
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export function testId(value) {
  if (!UUID.test(value)) throw new HttpError(404, 'Test not found.');
  return value;
}

export async function requireType(userId, type) {
  const { rows } = await query('SELECT account_type FROM profiles WHERE user_id = $1', [userId]);
  if (rows[0]?.account_type !== type) throw new HttpError(403, `Only ${type} accounts can do this.`);
}

// Requiring JSON also stops cross-site form posts.
export async function readJson(request, maxBytes = 2_000_000) {
  if (!request.headers.get('content-type')?.includes('application/json')) {
    throw new HttpError(415, 'Send JSON.');
  }
  const raw = await request.text();
  if (raw.length > maxBytes) throw new HttpError(413, 'That request is too large.');
  try {
    const body = JSON.parse(raw);
    if (body && typeof body === 'object') return body;
  } catch { /* handled below */ }
  throw new HttpError(400, 'The request was not valid JSON.');
}

export function text(value, label, max, { required = true } = {}) {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (!clean && required) throw new HttpError(400, `${label} is required.`);
  if (clean.length > max) throw new HttpError(400, `${label} must be ${max} characters or fewer.`);
  return clean;
}
