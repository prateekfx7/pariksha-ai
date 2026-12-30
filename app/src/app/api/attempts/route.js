import { handler, HttpError, readJson } from '@/lib/server/http';
import { transaction } from '@/lib/server/db';
import { attemptFromRow } from '@/lib/server/state';
import { gradeAnswers, nextSkillLevel, xpForAttempt } from '@/lib/scoring';
import { sampleQuizzes } from '@/data/mockData';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const POST = handler(async (request, userId) => {
  const { quizId, answers } = await readJson(request);
  if (!Array.isArray(answers)) throw new HttpError(400, 'Answers are missing.');

  return transaction(async (db) => {
    // Locking the profile keeps two simultaneous attempts from losing an update.
    const { rows: [profile] } = await db.query('SELECT xp FROM profiles WHERE user_id = $1 FOR UPDATE', [userId]);
    let quiz = sampleQuizzes.find((q) => q.id === quizId);
    if (!quiz && UUID.test(quizId)) {
      const { rows } = await db.query('SELECT * FROM quizzes WHERE id = $1 AND user_id = $2', [quizId, userId]);
      quiz = rows[0];
    }
    if (!quiz) throw new HttpError(404, 'Quiz not found.');

    const total = quiz.questions.length;
    const given = Array.from({ length: total }, (_, i) => (Number.isInteger(answers[i]) ? answers[i] : null));
    const correct = gradeAnswers(quiz.questions, given);

    const { rows: [skillRow] } = await db.query(
      'SELECT score FROM officer_skills WHERE user_id = $1 AND skill_name = $2', [userId, quiz.skill]);
    const previousLevel = skillRow?.score ?? 0;
    const level = nextSkillLevel(previousLevel, (correct / total) * 100, total);
    const xp = profile.xp + xpForAttempt(correct);

    const { rows: [attempt] } = await db.query(
      'INSERT INTO quiz_attempts (user_id, quiz_ref, quiz_title, skill, correct, total, answers) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',
      [userId, quizId, quiz.title, quiz.skill, correct, total, JSON.stringify(given)]);
    await db.query(
      `INSERT INTO officer_skills (user_id, skill_name, score) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, skill_name) DO UPDATE SET score = EXCLUDED.score, updated_at = now()`,
      [userId, quiz.skill, level]);
    await db.query('UPDATE profiles SET xp = $2 WHERE user_id = $1', [userId, xp]);
    return { attempt: attemptFromRow(attempt), previousLevel, level, xp };
  });
});
