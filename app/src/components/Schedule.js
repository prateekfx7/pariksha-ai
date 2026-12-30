'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { leftLabel, monthGrid, toDay } from '@/lib/schedule';

const WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const long = (day) => new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });

function Calendar({ events }) {
  const today = toDay(new Date());
  const [shown, setShown] = useState(() => { const d = new Date(); return { year: d.getFullYear(), month: d.getMonth() }; });
  const move = (n) => setShown(({ year, month }) => { const d = new Date(year, month + n, 1); return { year: d.getFullYear(), month: d.getMonth() }; });
  return (
    <div className="card cal">
      <div className="cal-head">
        <strong aria-live="polite">{new Date(shown.year, shown.month, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</strong>
        <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft size={18} /></button>
        <button type="button" className="icon-btn" aria-label="Next month" onClick={() => move(1)}><ChevronRight size={18} /></button>
      </div>
      <ol className="cal-grid">
        {WEEK.map((d) => <li key={d} className="cal-week" aria-hidden="true">{d}</li>)}
        {monthGrid(shown.year, shown.month).map((day, i) => {
          if (!day) return <li key={`x${i}`} aria-hidden="true" />;
          const notes = events.filter((e) => e.on === day);
          return (
            <li key={day} className={notes.length ? 'cal-day has-event' : 'cal-day'} aria-current={day === today ? 'date' : undefined} title={notes.map((n) => n.label).join(', ') || undefined}>
              {Number(day.slice(8))}
              {notes.length > 0 && <span className="sr-only">: {notes.map((n) => n.label).join(', ')}</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// `items` are upcoming dates. `past` are extra days to mark, such as tests already taken.
export default function Schedule({ items, past = [], empty }) {
  const events = [...past, ...items.map((i) => ({ on: i.on, label: `${i.title}, ${i.tag.toLowerCase()}` }))];
  return (
    <section>
      <h2 className="dash-title">Schedule</h2>
      <div className="sched">
        <Calendar events={events} />
        <div className="sched-list">
          {items.slice(0, 4).map((i) => (
            <Link key={i.id} href={i.href} className="card sched-item">
              <span className="sched-top"><strong>{i.title}</strong><em className={i.left < 0 ? 'chip chip-stale' : 'chip'}>{i.tag}</em></span>
              <b>{long(i.on)}</b>
              <span className="meter"><i style={{ width: `${i.passed * 100}%` }} /></span>
              <span className="muted">{leftLabel(i.left)}</span>
            </Link>
          ))}
          {!items.length && <p className="card muted">{empty}</p>}
        </div>
      </div>
    </section>
  );
}
