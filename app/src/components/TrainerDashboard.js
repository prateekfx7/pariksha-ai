'use client';
import Link from 'next/link';
import { CircleCheck, FilePlus2, Share2, Users } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { toDay, trainerSchedule } from '@/lib/schedule';
import { useResults } from '@/lib/useResults';
import Assistant from './Assistant';
import { Greeting, StatCard, Tile } from './DashParts';
import Schedule from './Schedule';

export default function TrainerDashboard() {
  const { user, quizzes } = useApp();
  const { results, error } = useResults();
  const shared = quizzes.filter((q) => results[q.id] || q.shareCode);
  const all = Object.entries(results).flatMap(([id, r]) => r.officers.map((o) => ({ ...o, quizId: id })));
  const done = all.filter((o) => o.percent !== null);
  const average = done.length ? Math.round(done.reduce((n, o) => n + o.percent, 0) / done.length) : null;
  const passed = done.filter((o) => o.percent >= 60).length;
  const hardest = quizzes.flatMap((q) => (results[q.id]?.hardest || []).map((h) => ({ ...h, quiz: q }))).sort((a, b) => b.wrong / b.total - a.wrong / a.total).slice(0, 4);

  return (
    <div className="dash">
      <div className="dash-main">
        <Greeting name={user.name.split(' ')[0]}>{quizzes.length ? 'Here is how your officers are doing.' : 'Make your first test from a PDF or a paper link, then share its code.'}</Greeting>
        {error && <p className="notice" role="alert">{error}</p>}
        <div className="stats">
          <StatCard title="Tests finished" href="/quiz" link="Tests" label="Of all tests given" value={`${done.length} of ${all.length}`} part={all.length ? done.length / all.length : 0} />
          <StatCard title="Average score" href="/quiz" link="Tests" label="Over all officers" value={average === null ? 'No results' : `${average}%`} part={(average || 0) / 100} />
          <StatCard title="Scored 60% or more" href="/quiz" link="Tests" label="Finished tests" value={`${passed} of ${done.length}`} part={done.length ? passed / done.length : 0} />
        </div>
        <div className="tiles4">
          <Tile icon={FilePlus2} value={quizzes.length} label="Tests made" href="/quiz" />
          <Tile icon={Share2} value={quizzes.filter((q) => q.shareCode).length} label="Tests shared" href="/quiz" />
          <Tile icon={Users} value={new Set(all.map((o) => o.parikshaId)).size} label="Officers reached" href="/quiz" />
          <Tile icon={CircleCheck} value={quizzes.reduce((n, q) => n + q.questionCount, 0)} label="Questions written" href="/quiz" />
        </div>
        <section className="card next">
          <div><h2>Make a test</h2><p className="muted">Up to 100 questions in one go from a PDF or a research paper link. Download it as a PDF or share a code.</p></div>
          <Link href="/quiz-generator" className="btn btn-dark">Make a test</Link>
        </section>
        <section className="card">
          <div className="card-head"><h2>Shared tests</h2><Link href="/quiz" className="link">All tests</Link></div>
          {shared.length ? (
            <ul className="rows">
              {shared.slice(0, 5).map((q) => {
                const r = results[q.id];
                return (
                  <li className="row" key={q.id}>
                    <div><strong>{q.title}</strong><span>{r ? `${r.finished} of ${r.officers.length} officers finished` : 'No officer has added it yet'}{q.shareCode ? ` · code ${q.shareCode}` : ' · sharing is off'}</span></div>
                    {r?.average != null && <b>{r.average}%</b>}
                    <Link href={`/quiz/${q.id}`} className="btn btn-light btn-sm">Results</Link>
                  </li>
                );
              })}
            </ul>
          ) : <p className="muted">Open a test and turn on sharing. Officers add it with the code.</p>}
        </section>
        {hardest.length > 0 && (
          <section className="card">
            <div className="card-head"><h2>Teach these again</h2></div>
            <ul className="rows">{hardest.map((h) => <li className="row" key={`${h.quiz.id}-${h.index}`}><div><strong>{h.question}</strong><span>{h.quiz.title}</span></div><b>{h.wrong} of {h.total} wrong</b></li>)}</ul>
          </section>
        )}
        <Schedule
          items={trainerSchedule({ quizzes }, toDay(new Date()))} empty="Give a shared test a due date and it appears here."
          past={done.map((o) => ({ on: toDay(o.completedAt), label: `${o.name} finished a test` }))}
        />
      </div>
      <Assistant ideas={['How do I teach sampling errors?', 'Ideas for a 30-minute session', 'What makes a good question?', 'How do I share a test?']} />
    </div>
  );
}
