import { useEffect, useRef, useState } from 'react';
import { formatMoney, formatNumber } from '../utils/format';

const H = 280;
const M = { top: 16, right: 16, bottom: 34, left: 64 };

function niceTicks(max, count = 4) {
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  return Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
}

/** Banda = 8 em cada 10 sessões; linha = sessão do meio */
export default function BankrollChart({ path, bankroll }) {
  const box = useRef(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const maxY = Math.max(bankroll, ...path.map((p) => p.p90)) * 1.08;
  const lastEntry = path.at(-1).entry;
  const x = (e) => M.left + (e / lastEntry) * (width - M.left - M.right);
  const y = (v) => H - M.bottom - (v / maxY) * (H - M.top - M.bottom);
  const line = (key) => path.map((p) => `${x(p.entry)},${y(p[key])}`);
  const point = active == null ? null : path[active];

  const move = (event) => {
    const px = event.clientX - box.current.getBoundingClientRect().left;
    const ratio = (px - M.left) / (width - M.left - M.right);
    setActive(Math.min(path.length - 1, Math.max(0, Math.round(ratio * (path.length - 1)))));
  };
  const onKeyDown = (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((i) => Math.min(path.length - 1, Math.max(0, (i ?? 0) + step)));
  };

  return (
    <div ref={box} className="relative" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setActive(null)}>
      <svg width={width} height={H} role="img" tabIndex={0} onKeyDown={onKeyDown} onBlur={() => setActive(null)} aria-label={`Evolução da banca: começa em ${formatMoney(bankroll)} e a sessão do meio acaba em ${formatMoney(path.at(-1).median)}`} className="block touch-pan-y">
        {niceTicks(maxY).map((t) => (
          <g key={t}>
            <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} stroke="#CBD6E4" />
            <text x={M.left - 10} y={y(t) + 4} textAnchor="end" fontSize="12" fill="#4A5D78">{formatNumber(t)} €</text>
          </g>
        ))}
        {[0, Math.round(lastEntry / 2), lastEntry].map((e, i) => (
          <text key={e} x={x(e)} y={H - 10} textAnchor={['start', 'middle', 'end'][i]} fontSize="12" fill="#4A5D78">
            {i === 0 ? 'Início' : `${e} entradas`}
          </text>
        ))}
        <polygon points={[...line('p90'), ...line('p10').reverse()].join(' ')} fill="#2456C7" opacity="0.18" />
        <line x1={M.left} x2={width - M.right} y1={y(bankroll)} y2={y(bankroll)} stroke="#0E1D33" strokeWidth="1.5" />
        <polyline points={line('median').join(' ')} fill="none" stroke="#2456C7" strokeWidth="2.5" strokeLinejoin="round" />
        {point && (
          <>
            <line x1={x(point.entry)} x2={x(point.entry)} y1={M.top} y2={H - M.bottom} stroke="#4A5D78" />
            <circle cx={x(point.entry)} cy={y(point.median)} r="5" fill="#2456C7" stroke="#EDF2F8" strokeWidth="2" />
          </>
        )}
      </svg>
      {point && (
        <div className="pointer-events-none absolute top-2 w-44 rounded bg-ink px-3 py-2 text-xs leading-relaxed text-white" style={{ left: Math.min(Math.max(0, x(point.entry) - 88), width - 176) }}>
          <strong>{point.entry} entradas</strong>
          <br />Sessão do meio: {formatMoney(point.median)}
          <br />Banda: {formatMoney(point.p10)} a {formatMoney(point.p90)}
        </div>
      )}
    </div>
  );
}
