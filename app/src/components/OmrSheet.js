// Four bubbles per row, like a printed answer sheet. Decorative: always pair it with text.
const LETTERS = ['A', 'B', 'C', 'D'];
const answerAt = (i) => (i * 7 + ((i * i) % 5)) % 4;

export default function OmrSheet({ rows = 100, filled = rows, perColumn = 25, animate = false }) {
  const columns = Array.from({ length: Math.ceil(rows / perColumn) }, (_, c) => c);
  return (
    <div className={`omr ${animate ? 'omr-animate' : ''}`} aria-hidden="true">
      {columns.map((c) => (
        <div className="omr-col" key={c}>
          {Array.from({ length: Math.min(perColumn, rows - c * perColumn) }, (_, r) => {
            const i = c * perColumn + r;
            return (
              <div className="omr-row" key={i}>
                <span className="omr-num">{i + 1}</span>
                {LETTERS.map((l, n) => {
                  const on = i < filled && answerAt(i) === n;
                  return <span key={l} className={`omr-dot ${on ? 'on' : ''}`} style={on && animate ? { '--i': i } : undefined}>{l}</span>;
                })}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
