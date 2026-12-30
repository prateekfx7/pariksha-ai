'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, FileText, X } from 'lucide-react';
import Logo, { Mark } from '@/components/Logo';
import CountUp from '@/components/CountUp';
import SkillBars from '@/components/SkillBars';
import { SegmentedControl } from '@/components/vendor/SegmentedControl';
import { courses, coursesFetchedOn, formatMinutes } from '@/data/courses';
import { calculateGaps, skills } from '@/data/skills';
import { useGSAP } from '@/lib/motion';
import { formatDate } from '@/lib/tests';
import { animateLanding, animatePreview } from './landingMotion';

const ROLE = 'Statistical Officer';
const EXAMPLE = calculateGaps({
  'Survey Design': 67, 'GIS & Spatial Analysis': 22, 'Data Science & Analytics': 44, 'AI & Machine Learning': 33, 'Statistical Methods': 56, 'Data Governance': 44,
}, ROLE);
const coursesFor = (skill, n) => courses.filter((c) => c.skill === skill).slice(0, n);

const PROBLEMS = [
  ['No visibility', 'Nobody measures an officer\'s real skill gaps, so training stays generic.'],
  ['Manual discovery', 'Finding the right course is left to the officer, and nothing shows if it helped.'],
  ['Handwritten quizzes', 'Trainers write every question by hand from PDFs and slides.'],
  ['Untracked decay', 'Skills fade over time. No one tracks which ones need a refresh.'],
];

const COMPARE = [
  ['Finding gaps', 'Not tracked', 'Scored for each officer'],
  ['Recommendations', 'One catalogue for everyone', 'Ranked by your biggest gap'],
  ['Assessments', 'Written by hand', 'Drafted from your documents'],
  ['Feedback', 'Ends at course completion', 'Levels update with every test'],
  ['Subject fit', 'General', 'Built for official statistics'],
];

const FAQ = [
  ['What is a Pariksha ID?', 'It is your account for this site. It keeps your results, levels and saved courses together. It is separate from your iGOT Karmayogi login.'],
  ['Who is it for?', 'Officers of the Indian Statistical Service, the Subordinate Statistical Service and state statistical departments.'],
  ['Why does the test come first?', 'Courses only help if they match a gap. The test measures six skills, and your result decides which courses you see first.'],
  ['Is it connected to iGOT Karmayogi?', 'Not directly. We list the courses iGOT shows publicly and link to them. You take the course on iGOT.'],
  ['Can I use my own material?', 'Yes. Upload a PDF or paste a link to a research paper and get up to 100 questions. You check each one before the test is saved.'],
  ['Who set the target levels?', 'We did, for each role. They are working targets, not official MoSPI norms.'],
];

function Nav() {
  const [light, setLight] = useState(false);
  useEffect(() => {
    const onScroll = () => setLight(window.scrollY > 620);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <header className={`l-nav l-intro ${light ? 'is-light' : ''}`}>
      <Link href="/" aria-label="Pariksha AI home"><Logo size={20} /></Link>
      <nav aria-label="Main"><a href="#problem">Problem</a><a href="#how">How it works</a><a href="#compare">Compare</a><a href="#questions">Questions</a></nav>
      <Link href="/login" className="l-nav-btn">Sign in</Link>
    </header>
  );
}

function Window({ view }) {
  const box = useRef(null);
  const shown = useRef(null);
  useGSAP(() => {
    animatePreview(box.current, shown.current === null || shown.current === view);
    shown.current = view;
  }, { scope: box, dependencies: [view], revertOnUpdate: true });
  return (
    <div className="l-window" ref={box}>
      <div className="l-window-bar"><Logo size={18} /><span>Example officer · {ROLE}</span></div>
      {view === 'test' && (
        <div className="l-window-test">
          <p className="muted">Question 7 of 30 · {skills[1]}</p>
          <h3>You have a table of district populations and a map of districts. What do you need to put the numbers on the map?</h3>
          <ul>{['A buffer around each district', 'A satellite image', 'A join on a shared district code', 'A heat map plug-in'].map((o, i) => <li key={o} className={i === 2 ? 'on' : ''}><span>{'ABCD'[i]}</span>{o}</li>)}</ul>
        </div>
      )}
      {view === 'gaps' && (
        <div className="l-window-gaps">
          <div><h3>Role readiness</h3><p className="big"><CountUp value={`${EXAMPLE.readiness}%`} delay={1.1} /></p><p className="muted">Biggest gap: {EXAMPLE.list[0].skill}, {EXAMPLE.list[0].gap} points below target.</p></div>
          <SkillBars rows={EXAMPLE.list} />
        </div>
      )}
      {view === 'courses' && (
        <div className="l-window-courses">
          {EXAMPLE.list.slice(0, 2).map((g) => (
            <div key={g.skill}>
              <p><strong>{g.skill}</strong><span className="muted">{g.gap} points to target</span></p>
              <ul className="rows">{coursesFor(g.skill, 2).map((c) => <li key={c.id} className="row"><div><strong>{c.title}</strong><span>{c.provider} · {formatMinutes(c.minutes)}</span></div></li>)}</ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Feature({ title, children, art, dark, flip }) {
  return (
    <article className={`l-feature ${flip ? 'flip' : ''}`}>
      <div className={`l-art ${dark ? 'dark' : ''}`} aria-hidden="true"><div className="l-mini">{art}</div></div>
      <div className="l-copy"><h3>{title}</h3><p>{children}</p></div>
    </article>
  );
}

export default function Landing() {
  const [view, setView] = useState('gaps');
  const page = useRef(null);
  useGSAP(() => animateLanding(page.current), { scope: page });
  const gis = coursesFor(skills[1], 3);
  return (
    <div className="landing" ref={page}>
      <Nav />
      <main>
        <section className="l-hero">
          <div className="l-hero-top">
            <a href="#problem" className="l-pill l-intro">For India&apos;s Official Statistical System <ArrowRight size={14} aria-hidden="true" /></a>
            <h1 className="l-intro">Find your skill gap.<br />Then close it.</h1>
            <p className="l-intro">Take one test. See which skills fall short of your role, and get the iGOT Karmayogi courses that fix them first.</p>
            <div className="l-cta l-intro">
              <span className="l-box">30 questions, 6 skills, 30 minutes</span>
              <Link href="/login" className="l-white">Take the test</Link>
            </div>
            <div className="l-tabs l-intro">
              <SegmentedControl variant="tray" size="lg" aria-label="Preview" value={view} onChange={setView} options={[{ value: 'test', label: 'Take a test' }, { value: 'gaps', label: 'See your gaps' }, { value: 'courses', label: 'Get courses' }]} />
            </div>
          </div>
          <div className="l-stage l-intro"><Window view={view} /></div>
        </section>

        <section className="l-problem" id="problem">
          <h2 className="l-label">The problem</h2>
          <div className="l-board">
            <p>iGOT Karmayogi has <b>7,251 courses</b> and over <b>2 crore learners</b>. Statistical officers still have no personal path from a skill gap to the right course.</p>
            <ul>{PROBLEMS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ul>
            <a href="#how" className="l-hang">How we solve it</a>
          </div>
          <p className="hint">iGOT figures from igotkarmayogi.gov.in, {formatDate(coursesFetchedOn)}.</p>
        </section>

        <section className="l-features" id="how">
          <h2 className="l-h2">From a test to the right course,<br />in one loop</h2>
          <Feature title="Measure the skill, not the certificate" art={<><p className="muted">Competency test</p><ul className="l-ticks">{skills.map((s) => <li key={s}><Check size={15} />{s}</li>)}</ul></>}>
            One test covers six skills that official statistics depends on. Harder questions carry more marks, and every answer comes with an explanation.
          </Feature>
          <Feature flip dark title="See each gap against your role" art={<><p className="muted">Example: {ROLE}</p><SkillBars rows={EXAMPLE.list.slice(0, 4)} /></>}>
            A Director and a Junior Statistical Officer need different levels. Your scores are compared with the target for your role, and the biggest gap comes first.
          </Feature>
          <Feature title="Get courses in the right order" art={<><p className="muted">{skills[1]}</p><ul className="l-list">{gis.map((c, i) => <li key={c.id}><b>{i + 1}</b><span>{c.title}</span></li>)}</ul></>}>
            Your gaps decide which iGOT Karmayogi courses you see first. Each one opens on iGOT, where you take it.
          </Feature>
          <Feature flip dark title="Turn training material into tests" art={<><p className="l-file"><FileText size={18} />Field manual.pdf</p><p><strong>100 questions drafted</strong></p><p className="muted">Trainer checks each answer before the test is saved</p></>}>
            Upload a manual or handbook and get up to 100 questions from it. A trainer reads, removes and approves before anyone takes the test.
          </Feature>
        </section>

        <section className="l-compare" id="compare">
          <h2 className="l-h2">Same officer, two paths</h2>
          <p className="l-prompt">“I am a {ROLE} and my GIS skills are weak. What should I do?”</p>
          <div className="l-lines" aria-hidden="true"><i /><i /></div>
          <div className="l-two">
            {[['Today', 1], ['With Pariksha AI', 2]].map(([name, col]) => (
              <div key={name} className={col === 2 ? 'with' : ''}>
                <h3>{name}</h3>
                <ul>{COMPARE.map((row) => <li key={row[0]}>{col === 2 ? <Check size={17} aria-hidden="true" /> : <X size={17} aria-hidden="true" />}<div><span>{row[0]}</span><strong>{row[col]}</strong></div></li>)}</ul>
              </div>
            ))}
          </div>
        </section>

        <section className="l-show">
          <div className="l-show-head">
            <h2>Know when a<br />skill needs a refresh</h2>
            <Link href="/login" className="l-white">Create your Pariksha ID</Link>
          </div>
          <div className="l-show-window">
            <p className="muted">Example data</p>
            <div className="table-wrap">
              <table>
                <thead><tr><th scope="col">Skill</th><th scope="col">Level</th><th scope="col">Target</th><th scope="col">Last tested</th><th scope="col">Status</th></tr></thead>
                <tbody>
                  {EXAMPLE.list.map((g, i) => {
                    const [days, state, label] = [[212, 'stale', 'Test again'], [141, 'ageing', 'Getting old'], [40, 'fresh', 'Up to date'], [40, 'fresh', 'Up to date'], [118, 'ageing', 'Getting old'], [12, 'fresh', 'Up to date']][i];
                    return <tr key={g.skill}><th scope="row">{g.skill}</th><td>{g.current}</td><td>{g.target}</td><td>{days} days ago</td><td><span className={`chip chip-${state}`}>{label}</span></td></tr>;
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="l-faq" id="questions">
          <h2 className="l-h2">Common questions</h2>
          <dl>{FAQ.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl>
        </section>
      </main>

      <footer className="l-foot">
        <div className="l-foot-top">
          <h2>Start with<br />one test.</h2>
          <div>
            <nav aria-label="Product"><strong>Product</strong><Link href="/login">Sign in</Link><a href="#how">How it works</a><a href="#compare">Compare</a></nav>
            <nav aria-label="Learn"><strong>Learn</strong><a href="https://igotkarmayogi.gov.in" target="_blank" rel="noopener noreferrer">iGOT Karmayogi</a><a href="https://www.mospi.gov.in" target="_blank" rel="noopener noreferrer">MoSPI</a><a href="#questions">Questions</a></nav>
          </div>
        </div>
        <p className="l-credit"><span>Built by team Aura Farmers, Oriental Institute of Science &amp; Technology, Bhopal</span><span>A student project. Not a Government of India website.</span></p>
        <div className="l-word" aria-hidden="true"><Mark size={200} /><span className="l-word-text">Pariksha</span></div>
      </footer>
    </div>
  );
}
