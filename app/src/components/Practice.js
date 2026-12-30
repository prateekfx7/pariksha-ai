'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';

export default function Practice() {
  const { mistakes, startPractice } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const list = Object.entries(mistakes).sort((a, b) => b[1] - a[1]);

  const start = async (skill) => {
    setBusy(skill);
    setError('');
    try { router.push(`/quiz/${(await startPractice(skill)).id}`); } catch (err) { setError(err.message); setBusy(''); }
  };
  return (
    <section className="card">
      <div className="card-head"><h2>Practise your mistakes</h2></div>
      {error && <p className="notice" role="alert">{error}</p>}
      {list.length ? (
        <ul className="rows">
          {list.map(([skill, n]) => (
            <li className="row" key={skill}>
              <div><strong>{skill}</strong><span>{n} {n === 1 ? 'question' : 'questions'} to get right{n > 20 ? ', 20 at a time' : ''}</span></div>
              <button type="button" className="btn btn-light btn-sm" disabled={Boolean(busy)} aria-label={`Practise ${skill}`} onClick={() => start(skill)}>{busy === skill ? 'Opening…' : 'Practise'}</button>
            </li>
          ))}
        </ul>
      ) : <p className="muted">You have no mistakes left to practise. Wrong answers from any test appear here.</p>}
    </section>
  );
}
