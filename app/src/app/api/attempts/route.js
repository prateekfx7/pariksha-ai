import { handler, HttpError, readJson, testId } from '@/lib/server/http';
import { transaction } from '@/lib/server/db';
import { attemptFromRow, findQuiz, quizFromRow } from '@/lib/server/state';
import { readAnswers, readSeconds, saveAttempt, saveLevel } from '@/lib/server/attempts';
import { countBySkill } from '@/lib/mistakes';
import { loadMistakes } from '@/lib/server/mistakes';
import { nextSkillLevel, xpForAttempt } from '@/lib/scoring';

export const POST = handler(async (request, userId) => {
  const body = await readJson(request);
  const quizId = testId(body.quizId);

  return transaction(async (db) => {
    // Locking the profile keeps two simultaneous attempts from losing an update.
    const { rows: [profile] } = await db.query('SELECT xp FROM profiles WHERE user_id = $1 FOR UPDATE', [userId]);
    const quiz = await findQuiz(db, userId, quizId);
    if (!quiz) throw new HttpError(404, 'Test not found.');
    if (quiz.done) throw new HttpError(409, "You have already taken this trainer's test.");

    const attempt = attemptFromRow(await saveAttempt(db, userId, {
      ref: quiz.id, title: quiz.title, skill: quiz.skill, questions: quiz.questions,
      answers: readAnswers(body.answers, quiz.questions.length), seconds: readSeconds(body.seconds),
    }));
    const { rows: [skillRow] } = await db.query(
      'SELECT score FROM officer_skills WHERE user_id = $1 AND skill_name = $2', [userId, quiz.skill]);
    const previousLevel = skillRow?.score ?? 0;
    // Practice repeats questions whose answers were already shown, so it proves nothing new.
    const practice = quiz.engine === 'practice';
    const level = practice ? previousLevel : nextSkillLevel(previousLevel, (attempt.score / attempt.totalQuestions) * 100, attempt.totalQuestions);
    const xp = profile.xp + (practice ? 0 : xpForAttempt(attempt.score));
    if (!practice) await saveLevel(db, userId, quiz.skill, level);
    await db.query('UPDATE profiles SET xp = $2 WHERE user_id = $1', [userId, xp]);
    return { attempt, previousLevel, level, xp, practice, mistakes: countBySkill(await loadMistakes(db, userId)), quiz: quizFromRow({ ...quiz, done: Boolean(quiz.assigned) }) };
  });
});
