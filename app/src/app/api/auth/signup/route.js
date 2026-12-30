import { handler, HttpError, readJson, text } from '@/lib/server/http';
import { createSession, hashPassword } from '@/lib/server/auth';
import { transaction } from '@/lib/server/db';
import { loadState } from '@/lib/server/state';

export const POST = handler(async (request) => {
  const body = await readJson(request);
  const email = text(body.email, 'Email', 254).toLowerCase();
  const name = text(body.name, 'Name', 120);
  const department = text(body.department, 'Department', 120);
  const password = typeof body.password === 'string' ? body.password : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  if (password.length < 8 || password.length > 200) throw new HttpError(400, 'Use a password of 8 to 200 characters.');

  const passwordHash = await hashPassword(password);
  let userId;
  try {
    userId = await transaction(async (db) => {
      const { rows } = await db.query(
        'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id', [email, passwordHash]);
      await db.query('INSERT INTO profiles (user_id, name, department) VALUES ($1, $2, $3)', [rows[0].id, name, department]);
      return rows[0].id;
    });
  } catch (err) {
    if (err.code === '23505') throw new HttpError(409, 'An account with this email already exists. Sign in instead.');
    throw err;
  }
  await createSession(userId);
  return loadState(userId);
}, { auth: false });
