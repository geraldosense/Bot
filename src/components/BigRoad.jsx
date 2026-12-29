import { useEffect, useMemo, useRef } from 'react';
import { bigRoad } from '../../shared/bacbo/stats.js';

const ROWS = 6;
const CELL = 26;
const COLOR = { Player: '#2456C7', Banker: '#C8283C' };

/** Coloca as séries em grelha; as que passam de 6 viram para a direita. */
function layout(columns) {
  const taken = new Set();
  const marks = [];
  let start = 0;
  for (const column of columns) {
    let col = start;
    let row = 0;
    while (taken.has(`${col}:0`)) col++;
    start = col + 1;
    column.cells.forEach((cell, i) => {
      if (i > 0) {
        if (row + 1 < ROWS && !taken.has(`${col}:${row + 1}`) && marks.at(-1).row === row && !marks.at(-1).turned) row++;
        else {
          col++;
          marks.at(-1).turned = true;
        }
      }
      const turned = i > 0 && marks.at(-1).turned;
      taken.add(`${col}:${row}`);
      marks.push({ ...cell, col, row, turned, outcome: column.outcome });
    });
  }
  return marks;
}

export default function BigRoad({ rounds, minColumns = 34, label = 'Registo das rondas' }) {
  const scroller = useRef(null);
  const marks = useMemo(() => layout(bigRoad(rounds)), [rounds]);
  const columns = Math.max(minColumns, marks.reduce((m, c) => Math.max(m, c.col + 2), 0));
  const width = columns * CELL;
  const height = ROWS * CELL;
  const lastId = marks.at(-1)?.id;

  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [lastId]);

  return (
    <div ref={scroller} className="overflow-x-auto" tabIndex={0} role="group" aria-label={label}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${label}: ${rounds.length} rondas`} className="block">
        <defs>
          <pattern id="road-grid" width={CELL} height={CELL} patternUnits="userSpaceOnUse">
            <path d={`M ${CELL} 0 L 0 0 0 ${CELL}`} fill="none" stroke="#CBD6E4" />
          </pattern>
        </defs>
        <rect width={width} height={height} fill="url(#road-grid)" />
        {marks.map((m) => {
          const x = m.col * CELL + CELL / 2;
          const y = m.row * CELL + CELL / 2;
          return (
            <g key={m.id}>
              <title>{`${m.outcome === 'Player' ? 'Azul' : 'Vermelho'}${m.ties ? `, seguido de ${m.ties} empate${m.ties > 1 ? 's' : ''}` : ''}`}</title>
              {/* Azul é anel, vermelho é cheio: distinguem-se sem depender da cor */}
              <circle cx={x} cy={y} r={m.outcome === 'Player' ? 8 : 9.5} fill={m.outcome === 'Player' ? '#EDF2F8' : COLOR.Banker} stroke={COLOR[m.outcome]} strokeWidth={m.outcome === 'Player' ? 3.5 : 0} />
              {m.ties > 0 && <line x1={x - 9} y1={y + 9} x2={x + 9} y2={y - 9} stroke="#0E1D33" strokeWidth="2.5" />}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
