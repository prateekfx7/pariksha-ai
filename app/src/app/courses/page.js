'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { courses, coursesFetchedOn } from '@/data/courses';
import { formatDate } from '@/lib/tests';
import CourseRow from '@/components/CourseRow';
import { SegmentedControl } from '@/components/vendor/SegmentedControl';

export default function CoursesPage() {
  const { user, gaps, enrolled, setCourseSaved } = useApp();
  const [view, setView] = useState('gaps');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  if (!user.diagnosticAt) {
    return (
      <section className="card start">
        <Lock size={24} aria-hidden="true" />
        <h1>Courses open after your competency test</h1>
        <p>Your result decides which of the {courses.length} iGOT Karmayogi courses come first.</p>
        <Link href="/diagnostic" className="btn btn-dark">Take the test</Link>
      </section>
    );
  }

  const save = async (id, saved) => {
    setError('');
    try { await setCourseSaved(id, saved); } catch (err) { setError(err.message); }
  };
  const list = (items) => <ul className="rows">{items.map((c) => <CourseRow key={c.id} course={c} saved={enrolled.includes(c.id)} onSave={save} />)}</ul>;
  const term = search.trim().toLowerCase();
  const matches = courses.filter((c) => `${c.title} ${c.provider} ${c.skill || ''}`.toLowerCase().includes(term));
  const saved = courses.filter((c) => enrolled.includes(c.id));
  const open = gaps.list.filter((g) => g.gap > 0);

  return (
    <>
      <h1 className="hello">Courses</h1>
      <SegmentedControl
        variant="tray" aria-label="Which courses to show" value={view} onChange={setView}
        options={[{ value: 'gaps', label: 'For your gaps' }, { value: 'all', label: `All (${courses.length})` }, { value: 'saved', label: `Saved (${saved.length})` }]}
      />
      {error && <p className="notice" role="alert">{error}</p>}

      {view === 'gaps' && (open.length ? open.map((g) => (
        <section className="card" key={g.skill}>
          <div className="card-head"><h2>{g.skill}</h2><span className="muted">{g.gap} points to target</span></div>
          {list(courses.filter((c) => c.skill === g.skill))}
        </section>
      )) : <section className="card"><h2>No gaps right now</h2><p className="muted">You meet every target for your role. Browse all courses to go further.</p></section>)}

      {view === 'all' && (
        <section className="card">
          <label className="search">Search courses<input type="search" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
          {matches.length ? list(matches) : <p className="muted">No course matches “{search}”.</p>}
        </section>
      )}
      {view === 'saved' && <section className="card">{saved.length ? list(saved) : <p className="muted">Save a course with the bookmark button and it will appear here.</p>}</section>}

      <p className="hint">These are the courses iGOT Karmayogi lists publicly, checked on {formatDate(coursesFetchedOn)}. Officers see the full catalogue after they sign in to iGOT.</p>
    </>
  );
}
