const key = (text) => text.toLowerCase().replace(/\s+/g, ' ').trim();

// Questions whose latest answer was wrong. `attempts` must be newest first, each with { skill, questions, answers }.
export function findMistakes(attempts) {
  const seen = new Set();
  const wrong = [];
  for (const { skill, questions, answers } of attempts) {
    questions.forEach((question, i) => {
      const id = key(question.question);
      if (seen.has(id)) return;
      seen.add(id);
      if (answers[i] !== question.correctAnswer) wrong.push({ skill, question });
    });
  }
  return wrong;
}

export const countBySkill = (mistakes) => mistakes.reduce((out, m) => ({ ...out, [m.skill]: (out[m.skill] || 0) + 1 }), {});
