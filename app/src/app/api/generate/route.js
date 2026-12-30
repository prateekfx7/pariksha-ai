import { handler, HttpError, readJson, text } from '@/lib/server/http';
import { BATCH_SIZE, SEGMENT_CHARS } from '@/lib/generation';
import { sharedAi, writeQuestions } from '@/lib/server/ai';
import { reserveQuota } from '@/lib/server/quota';

export const maxDuration = 150;

export const POST = handler(async (request, userId) => {
  const body = await readJson(request);
  const count = Math.min(BATCH_SIZE, Math.max(1, Math.trunc(Number(body.count)) || 1));
  const input = {
    count,
    source: text(body.text, 'Source text', SEGMENT_CHARS + 1000),
    skill: text(body.skill, 'Skill', 100),
    title: text(body.title, 'Title', 300, { required: false }),
    focus: text(body.focus, 'Focus', 200, { required: false }),
    exclude: Array.isArray(body.exclude) ? body.exclude.slice(-100).map((q) => String(q).slice(0, 200)) : [],
  };
  const ai = sharedAi();
  if (!ai) throw new HttpError(503, 'No AI key is set up.');
  await reserveQuota(userId, 'questions', count);
  return { questions: await writeQuestions(ai, input) };
});
