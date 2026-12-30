import { isDbConfigured } from './db';
import { currentUserId } from './auth';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Wraps a handler so errors become JSON and internal details stay in the log.
export function handler(fn, { auth = true, db = true } = {}) {
  return async (request) => {
    try {
      if (db && !isDbConfigured()) {
        throw new HttpError(503, 'The database is not set up. Use the demo, or ask your administrator to set DATABASE_URL.');
      }
      const userId = auth ? await currentUserId() : null;
      if (auth && !userId) throw new HttpError(401, 'Sign in to continue.');
      return Response.json(await fn(request, userId));
    } catch (err) {
      if (err instanceof HttpError) return Response.json({ error: err.message }, { status: err.status });
      console.error(`${request.method} ${new URL(request.url).pathname} failed:`, err);
      return Response.json({ error: 'Something went wrong on the server. Try again.' }, { status: 500 });
    }
  };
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
