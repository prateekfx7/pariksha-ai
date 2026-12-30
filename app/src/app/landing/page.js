'use client';
import { useState } from 'react';
import Link from 'next/link';
import OmrSheet from '@/components/OmrSheet';
import SkillRails from '@/components/SkillRails';
import { calculateGapScores, courses, requiredLevels } from '@/data/mockData';
import { nextSkillLevel } from '@/lib/scoring';
import './landing.css';

const EXAMPLE = {
  before: 'Outlier screening flags casual wage entries exceeding ',
  answer: '4 sigma',
  after: ' standard deviations from district median.',
  question: 'Casual wage entries are flagged when they are more than how far from the district median?',
  options: ['2 sigma', '3 sigma', '4 sigma', '6 sigma'],
};

const SAMPLE_LEVELS = {
  'Survey Design': 62, 'GIS & Spatial Analysis': 28, 'Data Science & Analytics': 51,
  'AI & Machine Learning': 34, 'Statistical Methods': 70, 'Data Governance': 46,
};

const FAQS = [
  ['Which files can I use?', 'PDF, TXT, MD and CSV files up to 50 MB. The PDF needs real text in it. Scanned pages do not work yet.'],
  ['Will I always get 100 questions?', 'No. 100 is the most you can ask for. A short document runs out of facts, so you get fewer and the app tells you how many it made.'],
  ['Are the answers always right?', 'No. AI can write a wrong answer. Check every question before you use a test for anything official. You can remove any question first.'],
  ['Do I need an AI key?', 'Only for questions written by Gemini. Without a key, the app makes fill-in-the-blank questions from the document’s own sentences.'],
  ['Is this an official iGOT or MoSPI service?', 'No. Pariksha AI is a separate project. The courses shown are a sample list and there is no live link to iGOT Karmayogi.'],
];

function TryQuestion() {
  const [picked, setPicked] = useState(null);
  const right = picked !== null && EXAMPLE.options[picked] === EXAMPLE.answer;
  return (
    <div className="try">
      <blockquote>
        <p>
          Outlier screening flags casual wage entries exceeding{' '}
          {picked === null ? <span className="gap-word"><span className="sr-only">hidden words</span></span> : <mark>{EXAMPLE.answer}</mark>}
          {EXAMPLE.after}
        </p>
        <footer>Sample manual, NSS 79th Round</footer>
      </blockquote>
      <div>
        <p className="try-q">{EXAMPLE.question}</p>
        <div className="exam-options">
          {EXAMPLE.options.map((o, i) => {
            const isRight = picked !== null && o === EXAMPLE.answer;
            const isWrong = picked === i && !isRight;
            return (
              <button key={o} type="button" className={`exam-option ${isRight ? 'right' : ''} ${isWrong ? 'wrong' : ''}`} aria-pressed={picked === i} disabled={picked !== null} onClick={() => setPicked(i)}>
                <span className="omr-dot">{'ABCD'[i]}</span>{o}
              </button>
            );
          })}
        </div>
        <p className="try-result" role="status">
          {picked === null ? 'Pick an answer to see the sentence it came from.' : right ? 'Correct.' : 'Not quite. The answer is 4 sigma.'}
          {picked !== null && <> <button type="button" className="link-btn" onClick={() => setPicked(null)}>Try again</button></>}
        </p>
      </div>
    </div>
  );
}

function RoleTargets() {
  const [role, setRole] = useState('Deputy Director');
  const { gapList } = calculateGapScores(SAMPLE_LEVELS, role);
  return (
    <figure>
      <label className="role-pick">
        <span>Compare with</span>
        <select className="form-input" value={role} onChange={(e) => setRole(e.target.value)}>
          {Object.keys(requiredLevels).map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>
      <SkillRails items={gapList} />
      <figcaption>Sample officer. Blue is the current level, red is the target for the chosen role.</figcaption>
    </figure>
  );
}

function ScoreWeight() {
  const [n, setN] = useState(50);
  const level = nextSkillLevel(40, 80, n);
  return (
    <figure className="weight">
      <div className="weight-out">
        <output htmlFor="weight-n">{level}</output>
        <p>is the new level after scoring 80% on a <strong>{n}-question</strong> test, starting from level 40.</p>
      </div>
      <input id="weight-n" type="range" min={5} max={100} step={5} value={n} onChange={(e) => setN(Number(e.target.value))} aria-label="Questions in the test" />
      <div className="weight-ends"><span>5 questions</span><span>100 questions</span></div>
    </figure>
  );
}

export default function LandingPage() {
  return (
    <div className="lp">
      <header className="lp-nav">
        <Link href="/" className="brand"><img src="/logo.png" alt="" />Pariksha AI</Link>
        <nav aria-label="Main">
          <a href="#example">Example</a>
          <a href="#skills">Skill levels</a>
          <a href="#data">Your data</a>
          <a href="#questions">Questions</a>
        </nav>
        <Link href="/dashboard" className="btn-secondary">Sign in</Link>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <h1>Turn a PDF into a <span style={{ whiteSpace: 'nowrap' }}>100-question</span> test</h1>
            <p>For officers and trainers in India’s official statistics system.</p>
            <Link href="/dashboard" className="btn-primary">Make a test</Link>
          </div>
          <div className="hero-sheet"><OmrSheet animate /></div>
        </section>

        <section id="example" className="band">
          <h2>Every question starts from a line in your document</h2>
          <TryQuestion />
        </section>

        <section className="band steps">
          <h2>From manual to test</h2>
          <ol>
            <li><h3>Upload the document</h3><p>The app reads the text in your browser and shows the page and word count.</p></li>
            <li><h3>Choose how many questions</h3><p>Ask for 5 to 100. Long documents are split up, so questions come from the whole file.</p></li>
            <li><h3>Check the answers</h3><p>Repeated and incomplete questions are dropped automatically. You remove any others you do not want.</p></li>
            <li><h3>Take the test</h3><p>You get 90 seconds per question. If you close the tab, your answers are still there when you return.</p></li>
          </ol>
        </section>

        <section className="band limit">
          <p className="limit-num">47</p>
          <div>
            <h2>is what our one-page sample can support</h2>
            <p>We asked for 100 questions without AI. The page has 47 facts that make a fair blank, so the app stopped there and said so.</p>
          </div>
        </section>

        <section id="skills" className="band">
          <h2>See which skill to work on first</h2>
          <RoleTargets />
        </section>

        <section className="band split">
          <div>
            <h2>A longer test counts for more</h2>
            <p>Five lucky answers should not change your profile much. Move the slider to see the effect.</p>
          </div>
          <ScoreWeight />
        </section>

        <section className="band">
          <h2>Find a course for the gap</h2>
          <p className="lead">These four come from the sample catalogue for GIS &amp; Spatial Analysis.</p>
          <table className="course-table">
            <thead><tr><th scope="col">Course</th><th scope="col">Provider</th><th scope="col">Level</th><th scope="col">Time</th></tr></thead>
            <tbody>
              {courses.filter((c) => c.skill === 'GIS & Spatial Analysis').map((c) => (
                <tr key={c.id}><th scope="row">{c.title}</th><td>{c.provider}</td><td>{c.level}</td><td>{c.duration}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section id="data" className="band">
          <h2>Where your data goes</h2>
          <dl className="data-list">
            <div><dt>Your PDF file</dt><dd>Stays in your browser. It is never uploaded.</dd></div>
            <div><dt>The text inside it</dt><dd>Goes to Google Gemini only if you turn on AI questions. For restricted documents, leave AI off.</dd></div>
            <div><dt>Your tests and scores</dt><dd>Saved in the PostgreSQL database your organisation runs. In the demo, they stay in your browser.</dd></div>
          </dl>
        </section>

        <section id="questions" className="band faq">
          <h2>Common questions</h2>
          <div>
            {FAQS.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
        </section>

        <section className="close">
          <h2>Start with a manual you already have</h2>
          <Link href="/dashboard" className="btn-primary">Make a test</Link>
        </section>
      </main>

      <footer className="lp-foot">
        <span className="brand"><img src="/logo.png" alt="" />Pariksha AI</span>
        <p>An independent project. Not a service of MoSPI or iGOT Karmayogi.</p>
      </footer>
    </div>
  );
}
