import { countOutcomes } from '../../shared/bacbo/stats.js';
import { COLORS } from '../utils/colors';

/** Catalogador: as últimas 100 rondas, da mais recente para a mais antiga */
export default function HistoryGrid({ rounds }) {
  const shown = rounds.slice(-100).reverse();
  const counts = countOutcomes(shown);
  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="m-0 text-sm font-bold text-white">CATALOGADOR</h2>
        <div className="flex gap-3 text-xs font-bold">
          {['Player', 'Banker', 'Tie'].map((o) => (
            <span key={o} className="flex items-center gap-1" style={{ color: COLORS[o].hex }}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[o].dot }} aria-hidden="true" />
              <span className="sr-only">{COLORS[o].bet}</span>
              {counts[o]}
            </span>
          ))}
        </div>
      </div>
      <ol className="m-0 grid list-none grid-cols-10 gap-1 p-0">
        {shown.map((r, i) => (
          <li
            key={r.id}
            title={COLORS[r.outcome].bet}
            className={`flex aspect-square items-center justify-center rounded-md text-[11px] font-bold text-white ${i === 0 ? 'ring-2 ring-cyan-400/80 ring-offset-1 ring-offset-zinc-950' : ''}`}
            style={{ background: COLORS[r.outcome].dot }}
          >
            {COLORS[r.outcome].bet[0]}
          </li>
        ))}
      </ol>
    </section>
  );
}
