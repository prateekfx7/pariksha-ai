'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { skills } from '@/data/skills';

// One hue, light to dark. The number is always shown, so colour is never the only signal.
const STEPS = ['#fff3ea', '#ffe0c8', '#ffc49c', '#f79a5f', '#b0410a'];
const cell = (level) => { const i = Math.min(4, Math.floor(level / 20)); return { background: STEPS[i], color: i === 4 ? '#fff' : 'var(--ink)' }; };

export default function DepartmentsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api('/api/departments').then((d) => { if (active) setData(d); }, (err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, []);

  return (
    <>
      <h1 className="hello">Departments</h1>
      <p className="lead">Average skill level by department, out of 100. No names are shown.</p>
      {error && <p className="notice" role="alert">{error}</p>}
      {!data && !error && <p className="muted" role="status">Loading…</p>}
      {data && (
        <section className="card">
          {data.departments.length ? (
            <>
              <div className="table-wrap">
                <table className="heat">
                  <thead><tr><th scope="col">Department</th><th scope="col">Officers</th>{skills.map((s) => <th scope="col" key={s}>{s}</th>)}</tr></thead>
                  <tbody>{data.departments.map((d) => <tr key={d.department}><th scope="row">{d.department}</th><td>{d.officers}</td>{skills.map((s) => <td key={s}><span style={cell(d.levels[s] ?? 0)}>{d.levels[s] ?? 'None'}</span></td>)}</tr>)}</tbody>
                </table>
              </div>
              <p className="heat-key">Lower{STEPS.map((c) => <i key={c} style={{ background: c }} />)}Higher</p>
            </>
          ) : <h2>No department has enough results yet</h2>}
          <p className="muted">A department appears once {data.minimum} of its officers have taken the competency test, so no single officer can be picked out.{data.hidden > 0 && ` ${data.hidden} ${data.hidden === 1 ? 'department is' : 'departments are'} still below that.`}</p>
        </section>
      )}
    </>
  );
}
