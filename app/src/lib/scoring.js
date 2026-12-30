// Longer tests are stronger evidence, so they move the level further.
export function nextSkillLevel(current, scorePercent, questionCount) {
  const weight = questionCount / (questionCount + 10);
  const next = current + (scorePercent - current) * weight;
  return Math.max(0, Math.min(100, Math.round(next)));
}

export function gradeAnswers(questions, answers) {
  return questions.reduce((n, q, i) => n + (answers[i] === q.correctAnswer ? 1 : 0), 0);
}

export const xpForAttempt = (correct) => correct * 10;
