import { handler, HttpError, readJson, requireType } from '@/lib/server/http';
import { query } from '@/lib/server/db';
import { loadMistakes } from '@/lib/server/mistakes';
import { quizFromRow } from '@/lib/server/state';
import { cleanQuestion, shuffle, shuffleOptions } from '@/lib/generation';
import { skills } from '@/data/skills';

const MAX = 20;

// Makes a short test from the questions this officer last got wrong in one skill.
export const POST = handler(async (request, userId) => {
  await requireType(userId, 'officer');
  const { skill } = await readJson(request);
  if (!skills.includes(skill)) throw new HttpError(400, 'Choose a skill from the list.');
  const questions = shuffle((await loadMistakes({ query }, userId)).filter((m) => m.skill === skill).slice(0, MAX))
    .map((m) => cleanQuestion(m.question)).filter(Boolean).map((q, i) => ({ id: i + 1, ...shuffleOptions(q) }));
  if (!questions.length) throw new HttpError(409, `You have no mistakes left in ${skill}.`);
  // A practice test that was opened but never finished is replaced, so they do not pile up.
  await query("DELETE FROM quizzes q WHERE user_id = $1 AND skill = $2 AND engine = 'practice' AND NOT EXISTS (SELECT 1 FROM quiz_attempts a WHERE a.quiz_ref = q.id::text)", [userId, skill]);
  const { rows } = await query(
    "INSERT INTO quizzes (user_id, title, skill, source_name, engine, questions) VALUES ($1, $2, $3, 'Questions you got wrong', 'practice', $4) RETURNING *",
    [userId, `Practice: ${skill}`, skill, JSON.stringify(questions)]);
  return quizFromRow(rows[0]);
});
