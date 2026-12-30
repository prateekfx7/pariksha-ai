'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap, MOTION, useGSAP } from '@/lib/motion';

const LETTERS = ['A', 'B', 'C', 'D'];
const clock = (s) => {
  const [h, m, sec] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60];
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(sec).padStart(2, '0')}`;
};

function readCheckpoint(key, total) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.v === 3 && saved.answers?.length === total) return saved;
  } catch { /* no usable checkpoint */ }
  return null;
}

// With `reveal`, each answer is marked as soon as it is checked. Without it, answers can be changed until the end.
export default function Exam({ title, questions, minutes, storageKey, reveal = false, onFinish }) {
  const total = questions.length;
  const [saved] = useState(() => readCheckpoint(storageKey, total));
  const [answers, setAnswers] = useState(() => saved?.answers || Array(total).fill(null));
  const [current, setCurrent] = useState(saved?.current || 0);
  const [endsAt] = useState(() => saved?.endsAt || Date.now() + minutes * 60000);
  const [left, setLeft] = useState(() => Math.max(0, Math.round((endsAt - Date.now()) / 1000)));
  const [choice, setChoice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef(null);
  const moved = useRef(false);

  const q = questions[current];
  const given = answers[current];
  const locked = reveal && given !== null;
  const answered = answers.filter((a) => a !== null).length;
  const timeUp = left <= 0;
  const last = current === total - 1;

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify({ v: 3, answers, current, endsAt })); } catch { /* storage is blocked */ }
  }, [answers, current, endsAt, storageKey]);

  // The end time is fixed, so a sleeping tab or a reload does not add time.
  useEffect(() => {
    if (timeUp) return;
    const timer = setInterval(() => setLeft(Math.max(0, Math.round((endsAt - Date.now()) / 1000))), 1000);
    return () => clearInterval(timer);
  }, [endsAt, timeUp]);

  useEffect(() => { if (moved.current) heading.current?.focus(); }, [current]);

  // A short slide in the direction of travel. The question can be read and answered while it moves.
  const card = useRef(null);
  const way = useRef(1);
  useGSAP(() => {
    if (moved.current) gsap.matchMedia().add(MOTION, () => { gsap.from(card.current.querySelectorAll('h1, .option'), { x: 18 * way.current, opacity: 0.2, duration: 0.25, stagger: 0.02, clearProps: 'transform,opacity' }); });
  }, { dependencies: [current], revertOnUpdate: true });

  const go = useCallback((index) => {
    way.current = index < current ? -1 : 1;
    moved.current = true;
    setCurrent(index);
    setChoice(null);
  }, [current]);
  const record = useCallback((value) => setAnswers((list) => list.map((a, i) => (i === current ? value : a))), [current]);
  const pick = useCallback((i) => (reveal ? setChoice(i) : record(i)), [record, reveal]);

  const finish = async () => {
    const open = total - answered;
    if (open && !timeUp && !window.confirm(`${open} ${open === 1 ? 'question has' : 'questions have'} no answer and will count as wrong. Finish the test?`)) return;
    setSaving(true);
    setError('');
    try {
      await onFinish(answers, minutes * 60 - left);
      try { localStorage.removeItem(storageKey); } catch { /* storage is blocked */ }
      window.scrollTo(0, 0);
    } catch (err) {
      setError(`Your result was not saved. ${err.message}`);
      setSaving(false);
    }
  };

  useEffect(() => {
    if (timeUp || saving) return;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      const letter = LETTERS.indexOf(e.key.toUpperCase());
      if (letter >= 0 && letter < q.options.length && !locked) pick(letter);
      else if (e.key === 'ArrowRight' && !last) go(current + 1);
      else if (e.key === 'ArrowLeft' && current > 0) go(current - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, go, last, locked, pick, q, saving, timeUp]);

  const selected = reveal ? (locked ? given : choice) : given;
  return (
    <div className="exam">
      <div className="exam-head">
        <strong>{title}</strong>
        <span className="exam-clock" role="timer" aria-label="Time left">{clock(left)}</span>
      </div>
      <div className="exam-bar" role="progressbar" aria-label="Questions answered" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered}><i style={{ width: `${(answered / total) * 100}%` }} /></div>

      <div className="card exam-card" ref={card}>
        <p className="muted">Question {current + 1} of {total}{q.skill ? ` · ${q.skill}` : ''}</p>
        <h1 tabIndex={-1} ref={heading}>{q.question}</h1>
        <div className="options">
          {q.options.map((option, i) => {
            const right = locked && i === q.correctAnswer;
            const wrong = locked && i === given && !right;
            return (
              <button key={i} type="button" className={`option ${right ? 'right' : ''} ${wrong ? 'wrong' : ''}`} aria-pressed={selected === i} disabled={locked || timeUp || saving} onClick={() => pick(i)}>
                <span>{LETTERS[i]}</span>{option}
                {right && <em>Correct</em>}{wrong && <em>Your answer</em>}
              </button>
            );
          })}
        </div>
        {locked && q.explanation && <p className="why" role="status">{q.explanation}</p>}
        {timeUp && <p className="notice" role="alert">Time is up. Finish the test to save your result.</p>}
        {error && <p className="notice" role="alert">{error}</p>}
        <div className="exam-nav">
          <button type="button" className="btn btn-light" disabled={current === 0} onClick={() => go(current - 1)}>Back</button>
          <span>
            {!last && !timeUp && (reveal ? !locked : given === null) && <button type="button" className="btn btn-plain" onClick={() => go(current + 1)}>Skip</button>}
            {reveal && !locked && !timeUp
              ? <button type="button" className="btn btn-dark" disabled={choice === null} onClick={() => record(choice)}>Check answer</button>
              : last || timeUp
                ? <button type="button" className="btn btn-dark" disabled={saving} onClick={finish}>{saving ? 'Saving…' : 'Finish test'}</button>
                : <button type="button" className="btn btn-dark" disabled={given === null} onClick={() => go(current + 1)}>Next</button>}
          </span>
        </div>
      </div>

      <details className="card exam-map">
        <summary>{answered} of {total} answered. See all questions</summary>
        <div>
          {answers.map((a, i) => (
            <button key={i} type="button" className={a !== null ? 'done' : ''} aria-current={i === current ? 'step' : undefined} aria-label={`Question ${i + 1}, ${a !== null ? 'answered' : 'not answered'}`} onClick={() => go(i)}>{i + 1}</button>
          ))}
        </div>
        {!last && !timeUp && <button type="button" className="btn btn-light btn-sm" disabled={saving} onClick={finish}>Finish now</button>}
      </details>
    </div>
  );
}
