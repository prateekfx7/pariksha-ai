import { query } from './db';

export const quizFromRow = (r) => ({
  id: r.id,
  title: r.title,
  skill: r.skill,
  difficulty: r.difficulty,
  sourceName: r.source_name,
  engine: r.engine,
  questionCount: r.questions.length,
  questions: r.questions,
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
  completedAt: r.completed_at,
});

export async function loadState(userId) {
  const [profile, skills, quizzes, attempts, enrolled] = await Promise.all([
    query('SELECT u.id, u.email, p.name, p.role, p.department, p.cadre, p.xp FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.id = $1', [userId]),
    query('SELECT skill_name, score FROM officer_skills WHERE user_id = $1', [userId]),
    query('SELECT * FROM quizzes WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50', [userId]),
    query('SELECT * FROM quiz_attempts WHERE user_id = $1 ORDER BY completed_at DESC LIMIT 200', [userId]),
    query('SELECT course_id FROM enrolled_courses WHERE user_id = $1 ORDER BY enrolled_at', [userId]),
  ]);
  return {
    user: profile.rows[0],
    skills: Object.fromEntries(skills.rows.map((r) => [r.skill_name, r.score])),
    quizzes: quizzes.rows.map(quizFromRow),
    attempts: attempts.rows.map(attemptFromRow),
    enrolled: enrolled.rows.map((r) => r.course_id),
  };
}
