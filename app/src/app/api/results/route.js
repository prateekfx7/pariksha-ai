import { handler, requireType } from '@/lib/server/http';
import { query } from '@/lib/server/db';
import { summariseTest } from '@/lib/results';

// Results for every test this trainer has shared, keyed by test id.
export const GET = handler(async (_request, userId) => {
  await requireType(userId, 'trainer');
  const { rows } = await query(
    `SELECT q.id AS quiz_id, q.questions, p.name, p.department, u.pariksha_id, a.correct, a.total, a.answers, a.seconds, a.completed_at
     FROM quizzes q
     JOIN shared_tests s ON s.quiz_id = q.id
     JOIN users u ON u.id = s.user_id
     JOIN profiles p ON p.user_id = s.user_id
     LEFT JOIN quiz_attempts a ON a.user_id = s.user_id AND a.quiz_ref = q.id::text
     WHERE q.user_id = $1
     ORDER BY a.completed_at DESC NULLS LAST, p.name`, [userId]);
  const byQuiz = Map.groupBy(rows, (r) => r.quiz_id);
  return Object.fromEntries([...byQuiz].map(([id, list]) => [id, summariseTest(list[0].questions, list)]));
});
