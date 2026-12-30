'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Bookmark, ClipboardCheck, Lock, Target, Timer } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { courses } from '@/data/courses';
import { skills } from '@/data/skills';
import { officerSchedule, toDay } from '@/lib/schedule';
import { groupTests, withoutPractice } from '@/lib/tests';
import Assistant from './Assistant';
import CourseRow from './CourseRow';
import { Greeting, StatCard, Tile } from './DashParts';
import JoinTest from './JoinTest';
import Notices from './Notices';
import Practice from './Practice';
import Schedule from './Schedule';
import SkillBars from './SkillBars';
import SpotlightCard from './vendor/SpotlightCard';

function FirstTest({ name }) {
  return (
    <>
      <h1 className="hello">Hello, {name}</h1>
      <SpotlightCard className="first" spotlightColor="#ff7a2e" intensity={0.3} spotlightSize={420}>
        <h2>Start with your competency test</h2>
        <p>30 questions, six skills, 30 minutes. It shows where you stand against the target for your role.</p>
        <ul>{skills.map((s) => <li key={s}>{s}</li>)}</ul>
        <Link href="/diagnostic" className="btn btn-white">Take the test</Link>
      </SpotlightCard>
      <section className="card locked">
        <Lock size={20} aria-hidden="true" />
        <div><h2>Your dashboard and courses open after the test</h2><p className="muted">We use your result to put {courses.length} iGOT Karmayogi courses in the right order for you.</p></div>
      </section>
    </>
  );
}

export default function OfficerDashboard() {
  const { user, gaps, quizzes, attempts, measured, enrolled, setCourseSaved } = useApp();
  const [error, setError] = useState('');
  const name = user.name.split(' ')[0];
  if (!user.diagnosticAt) return <FirstTest name={name} />;

  const open = gaps.list.filter((g) => g.gap > 0);
  const met = gaps.list.length - open.length;
  const tests = groupTests(withoutPractice(attempts, quizzes));
  const correct = tests.reduce((n, t) => n + t.correct, 0);
  const total = tests.reduce((n, t) => n + t.total, 0);
  const given = quizzes.filter((q) => q.assigned);
  const waiting = given.filter((q) => !q.done);
  // One course per gap first, then a second, so the biggest gap does not fill the list.
  const bySkill = open.map((g) => courses.filter((c) => c.skill === g.skill));
  const picks = [0, 1].flatMap((n) => bySkill.flatMap((list) => list.slice(n, n + 1))).slice(0, 4);
  const items = officerSchedule({ quizzes, measured, diagnosticAt: user.diagnosticAt }, toDay(new Date()));
  const save = async (id, saved) => {
    setError('');
    try { await setCourseSaved(id, saved); } catch (err) { setError(err.message); }
  };

  return (
    <div className="dash">
      <div className="dash-main">
        <Greeting name={name}>{open.length
          ? `Your biggest gap is ${open[0].skill}, ${open[0].gap} points below the target for a ${user.role}.`
          : `You meet every target for a ${user.role}.`}</Greeting>
        <Notices items={items} />
        <div className="stats">
          <StatCard title="Role readiness" href="/analytics" link="Analytics" label="Progress to your targets" value={`${gaps.readiness}%`} part={gaps.readiness / 100} />
          <StatCard title="Skills on target" href="/courses" link="Courses" label="Targets met" value={`${met} of ${gaps.list.length}`} part={met / gaps.list.length} />
          <StatCard title="Correct answers" href="/quiz" link="Tests" label="Over all your tests" value={`${Math.round((correct / total) * 100)}%`} part={correct / total} />
        </div>
        <div className="tiles4">
          <Tile icon={Timer} value={waiting.length} label="Tests to take" href="/quiz" />
          <Tile icon={Target} value={open.length} label="Skill gaps" href="/analytics" />
          <Tile icon={Bookmark} value={enrolled.length} label="Saved courses" href="/courses" />
          <Tile icon={ClipboardCheck} value={tests.length} label="Tests taken" href="/analytics" />
        </div>
        {error && <p className="notice" role="alert">{error}</p>}
        <section className="card">
          <div className="card-head"><h2>{picks.length ? 'Courses for your gaps' : 'Courses'}</h2><Link href="/courses" className="link">All {courses.length} courses</Link></div>
          {picks.length
            ? <ul className="rows">{picks.map((c) => <CourseRow key={c.id} course={c} note={c.skill} saved={enrolled.includes(c.id)} onSave={save} />)}</ul>
            : <p className="muted">You have no gaps right now. Browse all courses to go further.</p>}
        </section>
        <Practice />
        <section className="card">
          <div className="card-head"><h2>Your skills</h2><Link href="/quiz-generator" className="link">Practise with your own PDF</Link></div>
          <SkillBars rows={gaps.list} />
          <div className="cert">
            <p className="muted">{open.length ? `Your certificate opens when you meet all six targets. You have ${met}.` : 'You meet all six targets for your role.'}</p>
            {!open.length && <a className="btn btn-dark btn-sm" href="/api/certificate" download>Download certificate</a>}
          </div>
        </section>
        <Schedule items={items} past={tests.map((t) => ({ on: toDay(t.completedAt), label: `Took ${t.quizTitle}` }))} />
        <JoinTest />
      </div>
      <Assistant ideas={['What should I study first?', 'Explain my biggest gap', 'Which course fits me best?', 'Plan my next 7 days']} />
    </div>
  );
}
