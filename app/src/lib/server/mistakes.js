import { findMistakes } from '@/lib/mistakes';
import { diagnosticQuestions } from './diagnostic';

export async function loadMistakes(db, userId) {
  const { rows } = await db.query(
    `SELECT a.quiz_ref, a.skill, a.answers, q.questions
     FROM quiz_attempts a LEFT JOIN quizzes q ON q.id::text = a.quiz_ref
     WHERE a.user_id = $1 ORDER BY a.completed_at DESC LIMIT 200`, [userId]);
  return findMistakes(rows
    .map((r) => ({ skill: r.skill, answers: r.answers, questions: r.quiz_ref === 'diagnostic' ? diagnosticQuestions.filter((q) => q.skill === r.skill) : r.questions }))
    .filter((r) => r.questions));
}
