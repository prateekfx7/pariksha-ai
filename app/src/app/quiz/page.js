'use client';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { formatDate, groupTests } from '@/lib/tests';
import JoinTest from '@/components/JoinTest';
import PdfLinks from '@/components/PdfLinks';

const day = (d) => formatDate(`${d}T00:00:00`);

export default function TestsPage() {
  const { user, quizzes, attempts } = useApp();
  const trainer = user.accountType === 'trainer';
  const history = groupTests(attempts);
  const best = (id) => Math.max(...history.filter((t) => t.quizId === id).map((t) => t.percent));
  const given = quizzes.filter((q) => q.assigned);
  const own = quizzes.filter((q) => !q.assigned);

  return (
    <>
      <div className="title-row"><h1 className="hello">Tests</h1><Link href="/quiz-generator" className="btn btn-dark">Make a test</Link></div>
      {!trainer && <JoinTest />}
      {given.length > 0 && (
        <section className="card">
          <div className="card-head"><h2>From your trainers</h2></div>
          <ul className="rows">
            {given.map((q) => (
              <li className="row" key={q.id}>
                <div><strong>{q.title}</strong><span>{q.trainer} · {q.questionCount} questions{q.dueOn ? ` · due ${day(q.dueOn)}` : ''}</span></div>
                {q.done && <b>{best(q.id)}%</b>}
                <Link href={`/quiz/${q.id}`} className={`btn btn-sm ${q.done ? 'btn-light' : 'btn-dark'}`}>{q.done ? 'Details' : 'Start'}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="card">
        <div className="card-head"><h2>{trainer ? 'Your tests' : 'Your own tests'}</h2></div>
        <ul className="rows">
          {!trainer && (
            <li className="row">
              <div><strong>Competency test</strong><span>All six skills · 30 questions{user.diagnosticAt ? ` · taken ${formatDate(user.diagnosticAt)}` : ''}</span></div>
              <Link href="/diagnostic" className={`btn btn-sm ${user.diagnosticAt ? 'btn-light' : 'btn-dark'}`}>{user.diagnosticAt ? 'Details' : 'Start'}</Link>
            </li>
          )}
          {own.map((q) => {
            const top = best(q.id);
            return (
              <li className="row" key={q.id}>
                <div><strong>{q.title}</strong><span>{q.skill} · {q.questionCount} questions{q.shareCode ? ` · code ${q.shareCode}` : ''}{top >= 0 ? ` · best score ${top}%` : ''}</span></div>
                <PdfLinks id={q.id} />
                <Link href={`/quiz/${q.id}`} className="btn btn-dark btn-sm">{trainer ? 'Open' : top >= 0 ? 'Take again' : 'Start'}</Link>
              </li>
            );
          })}
        </ul>
        {!own.length && <p className="muted">Use a PDF or a research paper link to make your own {trainer ? '' : 'practice '}test.</p>}
      </section>
      {history.length > 0 && (
        <section className="card">
          <div className="card-head"><h2>Results</h2></div>
          <ul className="rows">{history.map((t) => <li className="row" key={t.id}><div><strong>{t.quizTitle}</strong><span>{t.skill} · {formatDate(t.completedAt)} · {t.correct} of {t.total} correct</span></div><b>{t.percent}%</b></li>)}</ul>
        </section>
      )}
    </>
  );
}
