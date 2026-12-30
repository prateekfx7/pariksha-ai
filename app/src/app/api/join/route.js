import { handler, HttpError, readJson, requireType, text } from '@/lib/server/http';
import { query } from '@/lib/server/db';
import { findQuiz, quizFromRow } from '@/lib/server/state';

export const POST = handler(async (request, userId) => {
  await requireType(userId, 'officer');
  const code = text((await readJson(request)).code, 'Test code', 20).toUpperCase().replace(/[\s-]/g, '');
  const { rows } = await query('SELECT id FROM quizzes WHERE share_code = $1', [code]);
  if (!rows[0]) throw new HttpError(404, 'No test has this code. Check it with your trainer.');
  await query('INSERT INTO shared_tests (quiz_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [rows[0].id, userId]);
  return quizFromRow(await findQuiz({ query }, userId, rows[0].id));
});
