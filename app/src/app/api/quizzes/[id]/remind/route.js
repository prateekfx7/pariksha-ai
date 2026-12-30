import { handler, HttpError, readJson, requireType, testId, text } from '@/lib/server/http';
import { query } from '@/lib/server/db';

// Puts a trainer's message on the dashboard of each officer who has not taken the test yet.
export const POST = handler(async (request, userId, { params }) => {
  await requireType(userId, 'trainer');
  const id = testId((await params).id);
  const message = text((await readJson(request)).message, 'Message', 300);
  const { rowCount } = await query(
    `UPDATE shared_tests s SET reminder = $3, reminded_at = now()
     FROM quizzes q
     WHERE q.id = s.quiz_id AND q.id = $1 AND q.user_id = $2
       AND (s.reminded_at IS NULL OR s.reminded_at < now() - interval '1 day')
       AND NOT EXISTS (SELECT 1 FROM quiz_attempts a WHERE a.user_id = s.user_id AND a.quiz_ref = q.id::text)`,
    [id, userId, message]);
  if (!rowCount) throw new HttpError(409, 'Everyone has finished, or was already reminded in the last day.');
  return { reminded: rowCount };
});
