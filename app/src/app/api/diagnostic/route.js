import { handler, HttpError, readJson } from '@/lib/server/http';
import { transaction } from '@/lib/server/db';
import { loadState } from '@/lib/server/state';
import { DIAGNOSTIC_MINUTES, diagnosticQuestions, publicQuestions } from '@/lib/server/diagnostic';
import { readAnswers, readSeconds, saveAttempt, saveLevel } from '@/lib/server/attempts';
import { gradeAnswers, weightedPercent, xpForAttempt } from '@/lib/scoring';
import { skills } from '@/data/skills';

const RETAKE_DAYS = 30;

export const GET = handler(async () => ({ minutes: DIAGNOSTIC_MINUTES, questions: publicQuestions }));

export const POST = handler(async (request, userId) => {
  const body = await readJson(request);
  const answers = readAnswers(body.answers, diagnosticQuestions.length);
  const seconds = readSeconds(body.seconds);

  await transaction(async (db) => {
    const { rows: [profile] } = await db.query('SELECT diagnostic_at FROM profiles WHERE user_id = $1 FOR UPDATE', [userId]);
    if (profile.diagnostic_at && Date.now() - profile.diagnostic_at.getTime() < RETAKE_DAYS * 86400000) {
      throw new HttpError(409, `You can take the competency test again ${RETAKE_DAYS} days after the last one.`);
    }
    for (const skill of skills) {
      const index = diagnosticQuestions.flatMap((q, i) => (q.skill === skill ? [i] : []));
      const questions = index.map((i) => diagnosticQuestions[i]);
      const given = index.map((i) => answers[i]);
      await saveAttempt(db, userId, {
        ref: 'diagnostic', title: 'Competency test', skill, questions, answers: given,
        seconds: seconds && Math.round(seconds / skills.length),
      });
      await saveLevel(db, userId, skill, weightedPercent(questions, given));
    }
    await db.query('UPDATE profiles SET xp = xp + $2, diagnostic_at = now() WHERE user_id = $1',
      [userId, xpForAttempt(gradeAnswers(diagnosticQuestions, answers))]);
  });
  return { state: await loadState(userId), answers, questions: diagnosticQuestions };
});
