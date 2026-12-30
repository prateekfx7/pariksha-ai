'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';

export default function JoinTest() {
  const { joinTest } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await joinTest(new FormData(e.currentTarget).get('code'));
      e.target.reset();
      router.push('/quiz');
    } catch (err) { setError(err.message); }
    setBusy(false);
  };
  return (
    <section className="card">
      <form className="join" onSubmit={submit}>
        <div>
          <h2>Have a code from your trainer?</h2>
          <p className="muted">The trainer will see your name, department, Pariksha ID and score for that test.</p>
        </div>
        <label><span className="sr-only">Test code</span><input name="code" required maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="8-letter code" /></label>
        <button type="submit" className="btn btn-dark" disabled={busy}>{busy ? 'Adding…' : 'Add test'}</button>
      </form>
      {error && <p className="notice" role="alert">{error}</p>}
    </section>
  );
}
