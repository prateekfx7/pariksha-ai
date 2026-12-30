'use client';
import { useState } from 'react';
import { formatDate } from '@/lib/tests';

// One series: score per test, oldest first. Points are HTML so they stay round and readable at any width.
export default function ScoreChart({ tests }) {
  const [active, setActive] = useState(null);
  const x = (i) => (tests.length === 1 ? 50 : (i / (tests.length - 1)) * 100);
  const line = tests.map((t, i) => `${x(i)},${100 - t.percent}`).join(' ');
  const shown = active === null ? null : tests[active];
  return (
    <figure className="chart" role="group" aria-label="Score per test, oldest to newest">
      <div className="chart-y" aria-hidden="true">{[100, 50, 0].map((n) => <span key={n}>{n}%</span>)}</div>
      <div className="chart-plot" onMouseLeave={() => setActive(null)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {[0, 50, 100].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} className="grid" vectorEffect="non-scaling-stroke" />)}
          <polyline points={line} className="line" vectorEffect="non-scaling-stroke" />
        </svg>
        {tests.map((t, i) => (
          <button key={t.id} type="button" className="dot" style={{ left: `${x(i)}%`, top: `${100 - t.percent}%` }} aria-label={`${t.quizTitle}, ${formatDate(t.completedAt)}: ${t.percent}%`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} />
        ))}
        {shown && (
          <div className="tip" style={{ left: `${Math.min(80, Math.max(20, x(active)))}%`, top: `${100 - shown.percent}%` }} data-below={shown.percent > 65 || undefined}>
            <strong>{shown.percent}%</strong><span>{shown.quizTitle}</span><span>{formatDate(shown.completedAt)}</span>
          </div>
        )}
      </div>
      <figcaption aria-hidden="true"><span>{formatDate(tests[0].completedAt)}</span>{tests.length > 1 && <span>{formatDate(tests.at(-1).completedAt)}</span>}</figcaption>
    </figure>
  );
}
