// One 0 to 100 scale per skill: the bar is the current level, the red mark is the target.
export default function SkillRails({ items }) {
  return (
    <ul className="rails">
      {items.map(({ skill, current, required, gap }) => (
        <li key={skill} className="rail">
          <span className="rail-name">{skill}</span>
          <span className="rail-track" aria-hidden="true">
            <span className="rail-fill" style={{ width: `${current}%` }} />
            <span className="rail-target" style={{ left: `${required}%` }} />
          </span>
          <span className="rail-value"><strong>{current}</strong> of {required}</span>
          <span className="rail-gap">{gap ? `${gap} to go` : 'Target met'}</span>
        </li>
      ))}
    </ul>
  );
}
