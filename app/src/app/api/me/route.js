import { handler, HttpError, readJson, text } from '@/lib/server/http';
import { currentUserId } from '@/lib/server/auth';
import { isDbConfigured, query, transaction } from '@/lib/server/db';
import { loadState } from '@/lib/server/state';
import { requiredLevels } from '@/data/mockData';

// Signed out is a normal answer here, not an error.
export const GET = handler(async () => {
  const serverKey = Boolean(process.env.GEMINI_API_KEY);
  if (!isDbConfigured()) return { user: null, dbConfigured: false, serverKey };
  const userId = await currentUserId();
  return { user: null, ...(userId ? await loadState(userId) : {}), dbConfigured: true, serverKey };
}, { auth: false, db: false });

export const PATCH = handler(async (request, userId) => {
  const body = await readJson(request);
  const name = text(body.name, 'Name', 120);
  const role = text(body.role, 'Role', 120);
  const department = text(body.department, 'Department', 120);
  if (!Object.hasOwn(requiredLevels, role)) throw new HttpError(400, 'Choose a role from the list.');
  await query('UPDATE profiles SET name = $2, role = $3, department = $4 WHERE user_id = $1', [userId, name, role, department]);
  return { ok: true };
});

// Clears results and enrolments. Generated quizzes and the account stay.
export const DELETE = handler(async (_request, userId) => {
  await transaction(async (db) => {
    await db.query('DELETE FROM quiz_attempts WHERE user_id = $1', [userId]);
    await db.query('DELETE FROM officer_skills WHERE user_id = $1', [userId]);
    await db.query('DELETE FROM enrolled_courses WHERE user_id = $1', [userId]);
    await db.query('UPDATE profiles SET xp = 0 WHERE user_id = $1', [userId]);
  });
  return { ok: true };
});
