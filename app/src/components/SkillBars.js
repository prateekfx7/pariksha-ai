// Level per skill against the target for the officer's role. One series, so one colour.
export default function SkillBars({ rows }) {
  return (
    <div className="bars">
      <p className="bars-key"><span><i className="key-fill" />Your level</span><span><i className="key-tick" />Target for your role</span></p>
      <ul>
        {rows.map((r) => (
          <li key={r.skill} tabIndex={0} data-tip={r.gap ? `${r.current} now, target ${r.target}. ${r.gap} points to go.` : `${r.current} now, target ${r.target}. Target met.`}>
            <span className="bars-name">{r.skill}</span>
            <span className="bars-track"><i style={{ width: `${r.current}%` }} /><b style={{ left: `${r.target}%` }} /></span>
            <span className="bars-value">{r.current}<span className="sr-only"> of 100, target {r.target}</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
