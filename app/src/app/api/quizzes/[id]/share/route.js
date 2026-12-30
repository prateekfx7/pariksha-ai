import { randomInt } from 'node:crypto';
import { handler, HttpError, readJson, requireType, testId } from '@/lib/server/http';
import { query } from '@/lib/server/db';

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L
const newCode = () => Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('');

// Turns sharing on or off and sets the due date. An existing code is kept.
export const POST = handler(async (request, userId, { params }) => {
  await requireType(userId, 'trainer');
  const id = testId((await params).id);
  const { shared = true, dueOn } = await readJson(request);
  if (dueOn && (!/^\d{4}-\d{2}-\d{2}$/.test(dueOn) || new Date(`${dueOn}T00:00:00Z`).toJSON()?.slice(0, 10) !== dueOn)) {
    throw new HttpError(400, 'Choose a valid due date.');
  }
  const { rows } = await query(
    `UPDATE quizzes SET share_code = CASE WHEN $3 THEN COALESCE(share_code, $4) END, due_on = $5
     WHERE id = $1 AND user_id = $2 RETURNING share_code`,
    [id, userId, Boolean(shared), newCode(), dueOn || null]);
  if (!rows[0]) throw new HttpError(404, 'Test not found.');
  return { shareCode: rows[0].share_code, dueOn: dueOn || null };
});
