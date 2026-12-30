'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { departments, requiredLevels } from '@/data/skills';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/tests';
import { gradeAnswers } from '@/lib/scoring';
import CountUp from '@/components/CountUp';
import Exam from '@/components/Exam';
import Review from '@/components/Review';
import SkillBars from '@/components/SkillBars';

export default function DiagnosticPage() {
  const { user, gaps, updateProfile, submitDiagnostic } = useApp();
  const [test, setTest] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const start = async (e) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    try {
      await updateProfile({ name: user.name, ...form });
      setTest(await api('/api/diagnostic'));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    const top = gaps.list[0];
    return (
      <>
        <div className="card result">
          <p className="muted">Competency test finished</p>
          <h1><CountUp value={`${gaps.readiness}% ready for your role`} /></h1>
          <p>You answered {gradeAnswers(result.questions, result.answers)} of {result.questions.length} correctly. {top.gap
            ? `Your biggest gap is ${top.skill}: ${top.gap} points below the target for a ${user.role}.`
            : `You meet every target for a ${user.role}.`}</p>
          <div className="actions"><Link href="/courses" className="btn btn-dark">See your courses</Link><Link href="/dashboard" className="btn btn-light">Go to home</Link></div>
        </div>
        <section className="card"><div className="card-head"><h2>Your skill levels</h2></div><SkillBars rows={gaps.list} /></section>
        <Review questions={result.questions} answers={result.answers} />
      </>
    );
  }
  if (test) {
    return (
      <Exam
        title="Competency test" questions={test.questions} minutes={test.minutes} storageKey={`pariksha_diagnostic_${user.id}`}
        onFinish={async (answers, seconds) => setResult(await submitDiagnostic(answers, seconds))}
      />
    );
  }
  return (
    <form className="card start" onSubmit={start}>
      <h1>Competency test</h1>
      <p>30 questions across six skills. You have 30 minutes. Answers and explanations appear at the end.</p>
      {user.diagnosticAt && <p className="muted">You last took it on {formatDate(user.diagnosticAt)}. A new test opens 30 days after that and replaces your levels.</p>}
      <div className="two">
        <label>Your role<select name="role" defaultValue={user.role}>{Object.keys(requiredLevels).map((r) => <option key={r}>{r}</option>)}</select></label>
        <label>Your department<select name="department" defaultValue={user.department}>{departments.map((d) => <option key={d}>{d}</option>)}</select></label>
      </div>
      <p className="hint">Your role sets the target level for each skill.</p>
      {error && <p className="notice" role="alert">{error}</p>}
      <button type="submit" className="btn btn-dark" disabled={busy}>{busy ? 'Opening…' : 'Start the test'}</button>
    </form>
  );
}
