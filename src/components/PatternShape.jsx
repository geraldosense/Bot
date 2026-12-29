/** Desenho pequeno do padrão, igual ao do manual */
export default function PatternShape({ runs }) {
  const rows = 5;
  const size = 11;
  if (!runs) {
    return (
      <svg width="55" height="55" aria-hidden="true">
        <circle cx="16" cy="28" r="8" fill="none" stroke="#2456C7" strokeWidth="3" />
        <line x1="6" y1="38" x2="26" y2="18" stroke="#0E1D33" strokeWidth="2.5" />
      </svg>
    );
  }
  const marks = [];
  let col = 0;
  runs.forEach((length, i) => {
    for (let n = 0; n < length; n++) {
      if (n >= rows) col++;
      marks.push({ x: col, y: Math.min(n, rows - 1), blue: i % 2 === 0 });
    }
    col++;
  });
  return (
    <svg width={Math.max(5, col) * size} height={rows * size} aria-hidden="true">
      {marks.map((m, i) => (
        <circle key={i} cx={m.x * size + size / 2} cy={m.y * size + size / 2} r={m.blue ? 3.5 : 4.5} fill={m.blue ? 'none' : '#C8283C'} stroke={m.blue ? '#2456C7' : 'none'} strokeWidth="2" />
      ))}
    </svg>
  );
}
