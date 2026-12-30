import { handler, HttpError, readJson, text } from '@/lib/server/http';
import { accountType, createSession, verifyPassword } from '@/lib/server/auth';
import { query } from '@/lib/server/db';
import { loadState } from '@/lib/server/state';

export const POST = handler(async (request) => {
  const body = await readJson(request);
  const email = text(body.email, 'Email', 254);
  const password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
  const { rows } = await query('SELECT u.id, u.password_hash, p.account_type FROM users u JOIN profiles p ON p.user_id = u.id WHERE lower(email) = lower($1)', [email]);
  if (!(await verifyPassword(password, rows[0]?.password_hash))) {
    throw new HttpError(401, 'That email and password do not match.');
  }
  const type = rows[0].account_type;
  if (type !== accountType(body.accountType)) throw new HttpError(403, `This is ${type === 'trainer' ? 'a trainer' : 'an officer'} account. Choose ${type === 'trainer' ? 'Trainer' : 'Officer'} above and sign in again.`);
  await createSession(rows[0].id);
  return loadState(rows[0].id);
}, { auth: false });
