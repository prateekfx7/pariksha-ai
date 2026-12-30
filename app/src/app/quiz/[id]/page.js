'use client';
import { use, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';

const LETTERS = ['A', 'B', 'C', 'D'];
const SECONDS_PER_QUESTION = 90;
const clock = (s) => {
  const [h, m, sec] = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60];
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(sec).padStart(2, '0')}`;
};

function readCheckpoint(key, total) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.v === 2 && saved.answers?.length === total) return saved;
  } catch { /* no usable checkpoint */ }
  return null;
}

export default function QuizPage({ params }) {
  const { id } = use(params);
  const { generatedQuizzes, currentUser } = useApp();
  const quiz = generatedQuizzes.find((q) => q.id === id);
  if (!quiz) {
    return (
      <div className="panel">
        <h2>This test is not in your account</h2>
        <p className="panel-sub">It may belong to another account or have been removed.</p>
        <Link href="/quiz" className="btn-primary" style={{ marginTop: 16, width: 'fit-content' }}>See all tests</Link>
      </div>
    );
  }
  return <Exam key={`${currentUser.id}-${quiz.id}`} quiz={quiz} userId={currentUser.id} />;
}

function Exam({ quiz, userId }) {
  const { submitAttempt } = useApp();
  const total = quiz.questions.length;
  const checkpointKey = `pariksha_test_${userId}_${quiz.id}`;

  const [saved] = useState(() => readCheckpoint(checkpointKey, total));
  const [answers, setAnswers] = useState(() => saved?.answers || Array(total).fill(null));
  const [current, setCurrent] = useState(saved?.current || 0);
  const [endsAt] = useState(() => saved?.endsAt || Date.now() + total * SECONDS_PER_QUESTION * 1000);
  const [left, setLeft] = useState(() => Math.max(0, Math.round((endsAt - Date.now()) / 1000)));
  const [choice, setChoice] = useState(null);
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const headingRef = useRef(null);
  const submitting = useRef(false);
  const moved = useRef(false);

  const question = quiz.questions[current];
  const given = answers[current];
  const checked = given !== null;
  const answered = answers.filter((a) => a !== null).length;
  const timeUp = left <= 0;

  const finish = useCallback(async () => {
    if (submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setError('');
    try {
      setResult(await submitAttempt(quiz, answers));
      try { localStorage.removeItem(checkpointKey); } catch { /* storage is blocked */ }
      window.scrollTo(0, 0);
    } catch (err) {
      setError(`Your result was not saved. ${err.message}`);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }, [answers, checkpointKey, quiz, submitAttempt]);

  useEffect(() => {
    if (result) return;
    try { localStorage.setItem(checkpointKey, JSON.stringify({ v: 2, answers, current, endsAt })); } catch { /* storage is blocked */ }
  }, [answers, current, endsAt, checkpointKey, result]);

  // The end time is fixed, so a sleeping tab or a reload does not add time.
  useEffect(() => {
    if (result || timeUp) return;
    const timer = setInterval(() => setLeft(Math.max(0, Math.round((endsAt - Date.now()) / 1000))), 1000);
    return () => clearInterval(timer);
  }, [endsAt, result, timeUp]);

  useEffect(() => { if (moved.current) headingRef.current?.focus(); }, [current, result]);

  const go = useCallback((index) => {
    moved.current = true;
    setCurrent(index);
    setChoice(null);
  }, []);

  const check = useCallback(() => {
    if (choice === null) return;
    setAnswers((list) => list.map((a, i) => (i === current ? choice : a)));
  }, [choice, current]);

  const requestFinish = useCallback(() => {
    const open = total - answered;
    if (!open || window.confirm(`${open} ${open === 1 ? 'question has' : 'questions have'} no answer and will count as wrong. Finish the test?`)) finish();
  }, [answered, finish, total]);

  useEffect(() => {
    if (result || timeUp) return;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      const option = '1234'.includes(e.key) ? Number(e.key) - 1 : 'abcd'.indexOf(e.key.toLowerCase());
      if (e.key.length === 1 && option >= 0 && !checked) setChoice(option);
      else if (e.key === 'ArrowLeft' && current > 0) go(current - 1);
      else if (e.key === 'ArrowRight' && current < total - 1) go(current + 1);
      else if (e.key === 'Enter' && !['BUTTON', 'A'].includes(e.target.tagName)) {
        if (!checked) check();
        else if (current < total - 1) go(current + 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [check, checked, current, go, result, timeUp, total]);

  if (result) return <Result quiz={quiz} answers={answers} result={result} headingRef={headingRef} />;

  return (
    <div className="exam">
      <div className="exam-main">
        <div className="exam-top">
          <span>{quiz.title}</span>
          <span style={{ whiteSpace: 'nowrap' }}>{current + 1} of {total}</span>
        </div>
        <h1 className="exam-q" tabIndex={-1} ref={headingRef}>{question.question}</h1>
        <div className="exam-options">
          {question.options.map((option, i) => {
            const right = checked && i === question.correctAnswer;
            const wrong = checked && i === given && !right;
            return (
              <button
                key={i} type="button"
                className={`exam-option ${right ? 'right' : ''} ${wrong ? 'wrong' : ''}`}
                aria-pressed={(checked ? given : choice) === i}
                disabled={checked || timeUp}
                onClick={() => setChoice(i)}
              >
                <span className="omr-dot">{LETTERS[i]}</span>{option}
                {right && <span className="mark">Correct</span>}
                {wrong && <span className="mark">Your answer</span>}
              </button>
            );
          })}
        </div>
        {checked && question.explanation && <p className="exam-why" role="status">{question.explanation}</p>}
        <div className="exam-nav">
          <button type="button" className="btn-secondary" disabled={current === 0} onClick={() => go(current - 1)}>Back</button>
          {!checked && !timeUp ? (
            <span style={{ display: 'flex', gap: 10 }}>
              {current < total - 1 && <button type="button" className="btn-secondary" onClick={() => go(current + 1)}>Skip</button>}
              <button type="button" className="btn-primary" disabled={choice === null} onClick={check}>Check answer</button>
            </span>
          ) : current < total - 1 ? (
            <button type="button" className="btn-primary" onClick={() => go(current + 1)}>Next question</button>
          ) : (
            <button type="button" className="btn-primary" disabled={saving} onClick={requestFinish}>{saving ? 'Saving…' : 'Finish test'}</button>
          )}
        </div>
      </div>

      <aside className="exam-side" aria-label="Answer sheet">
        {timeUp
          ? <p className="notice notice-error" role="alert">Time is up. Finish the test to save your result.</p>
          : <><p>Time left</p><p className="exam-time">{clock(left)}</p></>}
        <p>{answered} of {total} answered</p>
        <div className="exam-grid">
          {answers.map((a, i) => (
            <button
              key={i} type="button" className={a !== null ? 'answered' : ''}
              aria-current={i === current ? 'step' : undefined}
              aria-label={`Question ${i + 1}, ${a !== null ? 'answered' : 'not answered'}`}
              onClick={() => go(i)}
            >{i + 1}</button>
          ))}
        </div>
        {error && <p className="notice notice-error" role="alert" style={{ marginBottom: 12 }}>{error}</p>}
        <button type="button" className={`${timeUp ? 'btn-primary' : 'btn-secondary'} btn-wide`} disabled={saving} onClick={timeUp ? finish : requestFinish}>{saving ? 'Saving…' : 'Finish test'}</button>
      </aside>
    </div>
  );
}

function Result({ quiz, answers, result, headingRef }) {
  const [onlyWrong, setOnlyWrong] = useState(true);
  const { attempt, previousLevel, level } = result;
  const change = level - previousLevel;
  const items = quiz.questions
    .map((q, i) => ({ q, i, given: answers[i], ok: answers[i] === q.correctAnswer }))
    .filter((x) => !onlyWrong || !x.ok);

  return (
    <div className="panel">
      <p className="result-score">{attempt.scorePercent}%</p>
      <h1 className="page-title" tabIndex={-1} ref={headingRef} style={{ marginTop: 12, outline: 'none' }}>
        {attempt.score} of {attempt.totalQuestions} correct in {quiz.title}
      </h1>
      <p className="page-intro" style={{ marginBottom: 0 }}>
        Your {quiz.skill} level {change === 0 ? `stays at ${level}` : `went ${change > 0 ? 'up' : 'down'} from ${previousLevel} to ${level}`}.
        {' '}Longer tests change it more.
      </p>
      <div className="result-actions">
        <Link href="/dashboard" className="btn-primary">Go to dashboard</Link>
        <Link href="/recommendations" className="btn-secondary">See courses</Link>
        <button type="button" className="btn-secondary" onClick={() => window.print()}>Print result</button>
      </div>
      <div className="flex-between" style={{ gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
        <h2>{onlyWrong ? 'Questions to review' : 'All questions'}</h2>
        <button type="button" className="link-btn" onClick={() => setOnlyWrong((v) => !v)}>{onlyWrong ? 'Show all questions' : 'Show only mistakes'}</button>
      </div>
      {items.length === 0 && <p>Every answer was correct.</p>}
      <ol className="review">
        {items.map(({ q, i, given, ok }) => (
          <li key={i}>
            <p className="q">{i + 1}. {q.question}</p>
            <p className={ok ? 'ok' : 'no'}>Your answer: {given === null ? 'none' : q.options[given]}</p>
            {!ok && <p className="ok">Correct answer: {q.options[q.correctAnswer]}</p>}
            {q.explanation && <p style={{ color: 'var(--text-secondary)' }}>{q.explanation}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}
