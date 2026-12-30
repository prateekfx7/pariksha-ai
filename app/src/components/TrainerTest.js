'use client';
import { useState } from 'react';
import { Copy } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatDate } from '@/lib/tests';
import { useResults } from '@/lib/useResults';
import PdfLinks from './PdfLinks';
import Remind from './Remind';

export default function TrainerTest({ quiz }) {
  const { shareTest } = useApp();
  const { results, loading, error } = useResults();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [dueOn, setDueOn] = useState(quiz.dueOn || '');
  const result = results[quiz.id];

  const share = async (shared) => {
    setBusy(true);
    setMessage('');
    try {
      await shareTest(quiz.id, { shared, dueOn: dueOn || null });
      setMessage(shared ? 'Saved. Give the code to your officers.' : 'Sharing is off. Officers who already added the test keep it.');
    } catch (err) { setMessage(err.message); }
    setBusy(false);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(quiz.shareCode); setMessage('Code copied.'); } catch { setMessage(`Copy this code: ${quiz.shareCode}`); }
  };

  return (
    <>
      <div className="title-row"><div><h1 className="hello">{quiz.title}</h1><p className="muted">{quiz.skill} · {quiz.questionCount} questions · made {formatDate(quiz.createdAt)}</p></div><PdfLinks id={quiz.id} /></div>
      {(message || error) && <p className="notice" role="status">{message || error}</p>}
      <section className="card share">
        <div>
          <h2>{quiz.shareCode ? 'Test code' : 'Share with officers'}</h2>
          {quiz.shareCode
            ? <p className="share-code"><span>{quiz.shareCode}</span><button type="button" className="icon-btn" aria-label="Copy code" onClick={copy}><Copy size={18} /></button></p>
            : <p className="muted">Check every question first. Officers cannot see the answers until they finish.</p>}
        </div>
        <label>Due date (optional)<input type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} /></label>
        <div className="share-actions">
          <button type="button" className="btn btn-dark" disabled={busy} onClick={() => share(true)}>{quiz.shareCode ? 'Save date' : 'Get a code'}</button>
          {quiz.shareCode && <button type="button" className="btn btn-light" disabled={busy} onClick={() => share(false)}>Stop sharing</button>}
        </div>
      </section>

      <section className="card">
        <div className="card-head"><h2>Officer results</h2>{result?.average != null && <span className="muted">Average {result.average}%</span>}</div>
        {loading ? <p className="muted">Loading results…</p> : result ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th scope="col">Officer</th><th scope="col">Department</th><th scope="col">Pariksha ID</th><th scope="col">Score</th><th scope="col">Time</th><th scope="col">Finished</th></tr></thead>
              <tbody>{result.officers.map((o) => <tr key={o.parikshaId}><th scope="row">{o.name}</th><td>{o.department}</td><td>{o.parikshaId}</td><td>{o.percent === null ? 'Not taken' : `${o.percent}%`}</td><td>{o.seconds ? `${Math.max(1, Math.round(o.seconds / 60))} min` : ''}</td><td>{o.completedAt ? formatDate(o.completedAt) : ''}</td></tr>)}</tbody>
            </table>
          </div>
        ) : <p className="muted">Results appear here once an officer adds this test.</p>}
      </section>
      {result && result.finished < result.officers.length && <Remind quiz={quiz} waiting={result.officers.length - result.finished} />}
      {result?.hardest.length > 0 && (
        <section className="card">
          <div className="card-head"><h2>Most missed questions</h2></div>
          <ul className="rows">{result.hardest.map((h) => <li className="row" key={h.index}><div><strong>{h.question}</strong></div><b>{h.wrong} of {h.total} wrong</b></li>)}</ul>
        </section>
      )}
      <details className="card exam-map">
        <summary>See all questions and answers</summary>
        <ol className="gen-list">
          {quiz.questions.map((q) => <li key={q.id}><strong>{q.question}</strong><ul>{q.options.map((o, i) => <li key={i} className={i === q.correctAnswer ? 'is-answer' : ''}><span className="letter">{'ABCD'[i]}</span>{o}{i === q.correctAnswer && ' (correct)'}</li>)}</ul></li>)}
        </ol>
      </details>
    </>
  );
}
