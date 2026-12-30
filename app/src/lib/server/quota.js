import { HttpError } from './http';
import { transaction } from './db';

const LIMITS = {
  questions: () => [Number(process.env.GENERATION_DAILY_LIMIT) || 500, 'AI questions'],
  chat: () => [Number(process.env.CHAT_DAILY_LIMIT) || 20, 'assistant messages'],
};

// Counts the request before calling the AI provider, so parallel requests cannot pass the limit.
export async function reserveQuota(userId, kind, amount) {
  const [limit, label] = LIMITS[kind]();
  await transaction(async (db) => {
    await db.query('SELECT 1 FROM users WHERE id = $1 FOR UPDATE', [userId]);
    const { rows } = await db.query(
      "SELECT COALESCE(sum(questions), 0)::int AS used FROM generation_log WHERE user_id = $1 AND kind = $2 AND created_at > now() - interval '1 day'", [userId, kind]);
    if (rows[0].used + amount > limit) throw new HttpError(429, `You have reached today's limit of ${limit} ${label}.`);
    await db.query('INSERT INTO generation_log (user_id, kind, questions) VALUES ($1, $2, $3)', [userId, kind, amount]);
  });
}
