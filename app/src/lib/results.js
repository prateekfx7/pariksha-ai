// Turns one row per officer into what a trainer needs: who has finished, the average, and the questions most got wrong.
export function summariseTest(questions, rows) {
  const officers = rows.map((r) => ({
    name: r.name,
    department: r.department,
    parikshaId: r.pariksha_id,
    percent: r.total ? Math.round((r.correct / r.total) * 100) : null,
    seconds: r.seconds,
    completedAt: r.completed_at,
  }));
  const done = rows.filter((r) => r.total);
  const hardest = questions
    .map((q, index) => ({ index, question: q.question, wrong: done.filter((r) => r.answers[index] !== q.correctAnswer).length, total: done.length }))
    .filter((q) => q.wrong)
    .sort((a, b) => b.wrong - a.wrong)
    .slice(0, 5);
  return {
    officers,
    finished: done.length,
    average: done.length ? Math.round(done.reduce((n, r) => n + (r.correct / r.total) * 100, 0) / done.length) : null,
    hardest,
  };
}
