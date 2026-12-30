// Longer tests are stronger evidence, so they move the level further.
export function nextSkillLevel(current, scorePercent, questionCount) {
  const weight = questionCount / (questionCount + 10);
  const next = current + (scorePercent - current) * weight;
  return Math.max(0, Math.min(100, Math.round(next)));
}

export function gradeAnswers(questions, answers) {
  return questions.reduce((n, q, i) => n + (answers[i] === q.correctAnswer ? 1 : 0), 0);
}

// Starting level from the competency test. Harder questions carry more marks.
const MARKS = { Easy: 1, Medium: 2, Hard: 3 };
export function weightedPercent(questions, answers) {
  const marks = (q) => MARKS[q.difficulty] || MARKS.Medium;
  const total = questions.reduce((n, q) => n + marks(q), 0);
  const won = questions.reduce((n, q, i) => n + (answers[i] === q.correctAnswer ? marks(q) : 0), 0);
  return total ? Math.round((won / total) * 100) : 0;
}

// { Easy: [correct, total], ... }
export function countByDifficulty(questions, answers) {
  const out = {};
  questions.forEach((q, i) => {
    const row = (out[q.difficulty || 'Medium'] ||= [0, 0]);
    row[1] += 1;
    if (answers[i] === q.correctAnswer) row[0] += 1;
  });
  return out;
}

export const xpForAttempt = (correct) => correct * 10;

const DAY = 86400000;
// How recently a skill was measured. Levels older than six months need a new test.
export function freshness(measuredAt, now = Date.now()) {
  if (!measuredAt) return { state: 'none', label: 'Not tested', days: null };
  const days = Math.max(0, Math.floor((now - new Date(measuredAt).getTime()) / DAY));
  if (days <= 90) return { state: 'fresh', label: 'Up to date', days };
  if (days <= 180) return { state: 'ageing', label: 'Getting old', days };
  return { state: 'stale', label: 'Test again', days };
}
