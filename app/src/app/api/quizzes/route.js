import { handler, HttpError, readJson, text } from '@/lib/server/http';
import { query } from '@/lib/server/db';
import { quizFromRow } from '@/lib/server/state';
import { cleanQuestion, MAX_QUESTIONS } from '@/lib/generation';
import { skills } from '@/data/mockData';

export const POST = handler(async (request, userId) => {
  const body = await readJson(request);
  const title = text(body.title, 'Title', 200);
  if (!skills.includes(body.skill)) throw new HttpError(400, 'Choose a skill from the list.');
  if (!Array.isArray(body.questions) || body.questions.length < 1 || body.questions.length > MAX_QUESTIONS) {
    throw new HttpError(400, `A quiz needs 1 to ${MAX_QUESTIONS} questions.`);
  }
  const questions = body.questions.map(cleanQuestion);
  if (questions.includes(null)) throw new HttpError(400, 'One or more questions are incomplete.');

  const { rows } = await query(
    'INSERT INTO quizzes (user_id, title, skill, source_name, engine, questions) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
    [userId, title, body.skill, text(body.sourceName, 'Source name', 300, { required: false }) || null,
      body.engine === 'gemini' ? 'gemini' : 'offline',
      JSON.stringify(questions.map((q, i) => ({ id: i + 1, ...q })))]
  );
  return quizFromRow(rows[0]);
});
