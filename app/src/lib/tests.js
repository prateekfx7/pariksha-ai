// The competency test is stored as one row per skill. This joins those rows back into one test.
// Practice repeats old questions, so it is left out of scores and charts.
export const withoutPractice = (attempts, quizzes) => {
  const practice = new Set(quizzes.filter((q) => q.engine === 'practice').map((q) => q.id));
  return attempts.filter((a) => !practice.has(a.quizId));
};

export function groupTests(attempts) {
  const tests = [];
  const joined = new Map();
  for (const a of attempts) {
    if (a.quizId !== 'diagnostic') { tests.push({ ...a, correct: a.score, total: a.totalQuestions }); continue; }
    let test = joined.get(a.completedAt);
    if (!test) {
      test = { ...a, id: `diagnostic-${a.completedAt}`, skill: 'All six skills', correct: 0, total: 0, seconds: 0 };
      joined.set(a.completedAt, test);
      tests.push(test);
    }
    test.correct += a.score;
    test.total += a.totalQuestions;
    test.seconds += a.seconds || 0;
  }
  return tests.map((t) => ({ ...t, percent: Math.round((t.correct / t.total) * 100) }));
}

// Correct and total answers per difficulty, over every attempt.
export function byDifficulty(attempts) {
  return ['Easy', 'Medium', 'Hard'].map((level) => {
    const [correct, total] = attempts.reduce(([c, t], a) => {
      const row = a.breakdown?.[level] || [0, 0];
      return [c + row[0], t + row[1]];
    }, [0, 0]);
    return { level, correct, total, percent: total ? Math.round((correct / total) * 100) : null };
  });
}

export const formatDate = (value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
