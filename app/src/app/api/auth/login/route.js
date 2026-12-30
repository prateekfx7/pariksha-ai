import { handler, HttpError, readJson, text } from '@/lib/server/http';
import { createSession, verifyPassword } from '@/lib/server/auth';
import { query } from '@/lib/server/db';
import { loadState } from '@/lib/server/state';

export const POST = handler(async (request) => {
  const body = await readJson(request);
  const email = text(body.email, 'Email', 254);
  const password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
  const { rows } = await query('SELECT id, password_hash FROM users WHERE lower(email) = lower($1)', [email]);
  if (!(await verifyPassword(password, rows[0]?.password_hash))) {
    throw new HttpError(401, 'That email and password do not match.');
  }
  await createSession(rows[0].id);
  return loadState(rows[0].id);
}, { auth: false });
