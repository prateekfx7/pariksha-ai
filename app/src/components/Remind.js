'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/tests';

export default function Remind({ quiz, waiting }) {
  const [message, setMessage] = useState(() => `Please finish “${quiz.title.slice(0, 120)}”${quiz.dueOn ? ` by ${formatDate(`${quiz.dueOn}T00:00:00`)}` : ' soon'}.`);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { reminded } = await api(`/api/quizzes/${quiz.id}/remind`, { body: { message } });
      setStatus(`${reminded} ${reminded === 1 ? 'officer' : 'officers'} will see this on their dashboard.`);
    } catch (err) { setStatus(err.message); }
    setBusy(false);
  };
  return (
    <form className="card stack" onSubmit={send}>
      <h2>Remind {waiting} {waiting === 1 ? 'officer' : 'officers'} who {waiting === 1 ? 'has' : 'have'} not finished</h2>
      <label>Message<textarea rows={2} required maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} />
        <span className="hint">It appears on their dashboard, once a day at most. No email is sent.</span>
      </label>
      {status && <p className="notice" role="status">{status}</p>}
      <button type="submit" className="btn btn-dark" disabled={busy}>{busy ? 'Sending…' : 'Send reminder'}</button>
    </form>
  );
}
