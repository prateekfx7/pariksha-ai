import { countBySkill } from '@/lib/mistakes';
import { query } from './db';
import { loadMistakes } from './mistakes';

// A trainer's test arrives without its answers until the officer has taken it.
export const quizFromRow = (r) => ({
  id: r.id,
  title: r.title,
  skill: r.skill,
  difficulty: r.difficulty,
  sourceName: r.source_name,
  engine: r.engine,
  questionCount: r.questions.length,
  questions: r.assigned && !r.done ? r.questions.map(({ question, options, difficulty }) => ({ question, options, difficulty })) : r.questions,
  shareCode: r.assigned ? null : r.share_code,
  dueOn: r.due,
  assigned: Boolean(r.assigned),
  trainer: r.trainer_name || null,
  done: Boolean(r.done),
  reminder: r.done ? null : r.reminder || null,
  addedAt: r.joined_at || r.created_at,
  createdAt: r.created_at,
});

export const attemptFromRow = (r) => ({
  id: r.id,
  quizId: r.quiz_ref,
  quizTitle: r.quiz_title,
  skill: r.skill,
  score: r.correct,
  totalQuestions: r.total,
  scorePercent: Math.round((r.correct / r.total) * 100),
  breakdown: r.breakdown,
  seconds: r.seconds,
  completedAt: r.completed_at,
});

const userFromRow = ({ pariksha_id: parikshaId, diagnostic_at: diagnosticAt, account_type: accountType, ...rest }) => ({ ...rest, parikshaId, diagnosticAt, accountType });

const DUE = "to_char(q.due_on, 'YYYY-MM-DD') AS due";
const ASSIGNED = `SELECT q.*, ${DUE}, true AS assigned, p.name AS trainer_name, s.joined_at, s.reminder,
    EXISTS (SELECT 1 FROM quiz_attempts a WHERE a.user_id = s.user_id AND a.quiz_ref = q.id::text) AS done
  FROM shared_tests s JOIN quizzes q ON q.id = s.quiz_id JOIN profiles p ON p.user_id = q.user_id
  WHERE s.user_id = $1`;

// A test the user made or was given, or undefined.
export async function findQuiz(db, userId, quizId) {
  const own = await db.query(`SELECT q.*, ${DUE} FROM quizzes q WHERE q.user_id = $1 AND q.id = $2`, [userId, quizId]);
  return own.rows[0] || (await db.query(`${ASSIGNED} AND q.id = $2`, [userId, quizId])).rows[0];
}

export async function loadState(userId) {
  const [profile, skills, quizzes, assigned, attempts, enrolled, mistakes] = await Promise.all([
    query('SELECT u.id, u.email, u.pariksha_id, p.name, p.role, p.department, p.xp, p.diagnostic_at, p.account_type FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.id = $1', [userId]),
    query('SELECT skill_name, score, updated_at FROM officer_skills WHERE user_id = $1', [userId]),
    query(`SELECT q.*, ${DUE} FROM quizzes q WHERE q.user_id = $1 ORDER BY q.created_at DESC LIMIT 50`, [userId]),
    query(`${ASSIGNED} ORDER BY s.joined_at DESC LIMIT 50`, [userId]),
    query('SELECT * FROM quiz_attempts WHERE user_id = $1 ORDER BY completed_at DESC LIMIT 200', [userId]),
    query('SELECT course_id FROM enrolled_courses WHERE user_id = $1 ORDER BY enrolled_at', [userId]),
    loadMistakes({ query }, userId),
  ]);
  return {
    user: userFromRow(profile.rows[0]),
    skills: Object.fromEntries(skills.rows.map((r) => [r.skill_name, r.score])),
    measured: Object.fromEntries(skills.rows.map((r) => [r.skill_name, r.updated_at])),
    quizzes: [...assigned.rows, ...quizzes.rows].map(quizFromRow),
    attempts: attempts.rows.map(attemptFromRow),
    mistakes: countBySkill(mistakes),
    enrolled: enrolled.rows.map((r) => r.course_id),
  };
}
