import { handler, HttpError, readJson, text } from '@/lib/server/http';
import { currentUserId } from '@/lib/server/auth';
import { isDbConfigured, query, transaction } from '@/lib/server/db';
import { BATCH_SIZE, SEGMENT_CHARS } from '@/lib/generation';
import { generateWithGemini } from '@/lib/server/gemini';

export const maxDuration = 120;

// Counts the request before calling Gemini, so parallel batches cannot pass the limit.
async function reserveSharedQuota(userId, count) {
  const limit = Number(process.env.GENERATION_DAILY_LIMIT) || 500;
  await transaction(async (db) => {
    await db.query('SELECT 1 FROM users WHERE id = $1 FOR UPDATE', [userId]);
    const { rows } = await db.query(
      "SELECT COALESCE(sum(questions), 0)::int AS used FROM generation_log WHERE user_id = $1 AND created_at > now() - interval '1 day'", [userId]);
    if (rows[0].used + count > limit) {
      throw new HttpError(429, `You have reached today's limit of ${limit} AI questions.`);
    }
    await db.query('INSERT INTO generation_log (user_id, questions) VALUES ($1, $2)', [userId, count]);
  });
}

export const POST = handler(async (request) => {
  const body = await readJson(request);
  const source = text(body.text, 'Source text', SEGMENT_CHARS + 1000);
  const count = Math.min(BATCH_SIZE, Math.max(1, Math.trunc(Number(body.count)) || 1));
  const ownKey = request.headers.get('x-gemini-key')?.trim();

  let key = ownKey;
  if (!key) {
    key = process.env.GEMINI_API_KEY;
    if (!key) throw new HttpError(503, 'No Gemini key is set up.');
    const userId = isDbConfigured() ? await currentUserId() : null;
    if (!userId) throw new HttpError(401, 'Sign in to use the shared AI key, or add your own in Settings.');
    await reserveSharedQuota(userId, count);
  }

  return {
    questions: await generateWithGemini({
      key, source, count,
      skill: text(body.skill, 'Skill', 100),
      title: text(body.title, 'Title', 300, { required: false }),
      focus: text(body.focus, 'Focus', 200, { required: false }),
      exclude: Array.isArray(body.exclude) ? body.exclude.slice(-100).map((q) => String(q).slice(0, 200)) : [],
    }),
  };
}, { auth: false, db: false });
