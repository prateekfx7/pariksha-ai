'use client';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { freshness } from '@/lib/scoring';
import { byDifficulty, formatDate, groupTests, withoutPractice } from '@/lib/tests';
import Practice from '@/components/Practice';
import ScoreChart from '@/components/ScoreChart';

export default function AnalyticsPage() {
  const { attempts: all, quizzes, gaps, measured } = useApp();
  const attempts = withoutPractice(all, quizzes);
  if (!attempts.length) {
    return (
      <section className="card start">
        <h1>No results yet</h1>
        <p>Your scores, pace and weak spots appear here after your first test.</p>
        <Link href="/diagnostic" className="btn btn-dark">Take the competency test</Link>
      </section>
    );
  }
  const tests = groupTests(attempts).reverse();
  const total = tests.reduce((n, t) => n + t.total, 0);
  const correct = tests.reduce((n, t) => n + t.correct, 0);
  const timed = tests.filter((t) => t.seconds);
  const pace = timed.length ? Math.round(timed.reduce((n, t) => n + t.seconds, 0) / timed.reduce((n, t) => n + t.total, 0)) : null;
  const levels = byDifficulty(attempts).filter((d) => d.total);
  const weakest = [...levels].sort((a, b) => a.percent - b.percent)[0];

  return (
    <>
      <div className="title-row"><h1 className="hello">Analytics</h1><Link href="/departments" className="btn btn-light">Departments</Link></div>
      <dl className="tiles">
        <div><dt>Tests taken</dt><dd>{tests.length}</dd></div>
        <div><dt>Correct answers</dt><dd>{Math.round((correct / total) * 100)}%</dd></div>
        <div><dt>Role readiness</dt><dd>{gaps.readiness}%</dd></div>
        <div><dt>Time per question</dt><dd>{pace === null ? 'Not timed' : `${pace} s`}</dd></div>
      </dl>

      <section className="card">
        <div className="card-head"><h2>Score per test</h2></div>
        {tests.length > 1 ? <ScoreChart tests={tests} /> : <p className="muted">You scored {tests[0].percent}% in your first test. Take another and your trend appears here.</p>}
      </section>

      <section className="card">
        <div className="card-head"><h2>Where you lose marks</h2></div>
        <ul className="plainbars">
          {levels.map((d) => <li key={d.level}><span>{d.level} questions</span><i><b style={{ width: `${d.percent}%` }} /></i><span>{d.percent}%</span></li>)}
        </ul>
        {weakest && weakest.percent < 100 && <p className="muted">{weakest.level} questions cost you the most: {weakest.total - weakest.correct} of {weakest.total} were wrong.</p>}
      </section>

      <Practice />

      <section className="card">
        <div className="card-head"><h2>Skill freshness</h2></div>
        <p className="muted">Skills fade without practice. A level is up to date for 90 days after a test and needs a new test after 180.</p>
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">Skill</th><th scope="col">Level</th><th scope="col">Target</th><th scope="col">Gap</th><th scope="col">Last tested</th><th scope="col">Status</th></tr></thead>
            <tbody>
              {gaps.list.map((g) => {
                const f = freshness(measured[g.skill]);
                return <tr key={g.skill}><th scope="row">{g.skill}</th><td>{g.current}</td><td>{g.target}</td><td>{g.gap || 'None'}</td><td>{measured[g.skill] ? formatDate(measured[g.skill]) : 'Never'}</td><td><span className={`chip chip-${f.state}`}>{f.label}</span></td></tr>;
              })}
            </tbody>
          </table>
        </div>
        <p className="hint">Targets are set by Pariksha AI for each role. They are not official MoSPI norms.</p>
      </section>
    </>
  );
}
