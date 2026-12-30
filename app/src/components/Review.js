'use client';
import { useState } from 'react';

export default function Review({ questions, answers }) {
  const [all, setAll] = useState(false);
  const items = questions.map((q, i) => ({ q, i, given: answers[i], ok: answers[i] === q.correctAnswer })).filter((x) => all || !x.ok);
  return (
    <section className="card">
      <div className="card-head">
        <h2>{all ? 'All questions' : 'Learn from your mistakes'}</h2>
        <button type="button" className="link" onClick={() => setAll((v) => !v)}>{all ? 'Show only mistakes' : 'Show all questions'}</button>
      </div>
      {!items.length && <p className="muted">Every answer was correct.</p>}
      <ol className="review">
        {items.map(({ q, i, given, ok }) => (
          <li key={i}>
            <strong>{i + 1}. {q.question}</strong>
            <p>Your answer: {given === null ? 'none' : q.options[given]}{ok && ' (correct)'}</p>
            {!ok && <p><b>Correct answer: {q.options[q.correctAnswer]}</b></p>}
            {q.explanation && <p className="muted">{q.explanation}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}
