import { countByDifficulty, gradeAnswers } from '@/lib/scoring';
import { HttpError } from './http';

export function readAnswers(answers, total) {
  if (!Array.isArray(answers)) throw new HttpError(400, 'Answers are missing.');
  return Array.from({ length: total }, (_, i) => (Number.isInteger(answers[i]) ? answers[i] : null));
}

export const readSeconds = (value) => (Number.isFinite(value) && value > 0 ? Math.min(Math.round(value), 86400) : null);

export async function saveAttempt(db, userId, { ref, title, skill, questions, answers, seconds }) {
  const { rows } = await db.query(
    `INSERT INTO quiz_attempts (user_id, quiz_ref, quiz_title, skill, correct, total, answers, breakdown, seconds)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [userId, ref, title, skill, gradeAnswers(questions, answers), questions.length, JSON.stringify(answers),
      JSON.stringify(countByDifficulty(questions, answers)), seconds]);
  return rows[0];
}

export const saveLevel = (db, userId, skill, level) => db.query(
  `INSERT INTO officer_skills (user_id, skill_name, score) VALUES ($1, $2, $3)
   ON CONFLICT (user_id, skill_name) DO UPDATE SET score = EXCLUDED.score, updated_at = now()`,
  [userId, skill, level]);
