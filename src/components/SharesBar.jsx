import { countOutcomes } from '../../shared/bacbo/stats.js';
import { formatPercent } from '../utils/format';

const PARTS = [
  ['Player', 'bg-player text-white', 'Azul'],
  ['Tie', 'bg-gold text-ink', 'Empate'],
  ['Banker', 'bg-banker text-white', 'Vermelho'],
];

/** Percentagem do que já saiu nas rondas recebidas */
export default function SharesBar({ rounds }) {
  const counts = countOutcomes(rounds);
  return (
    <div>
      <div className="flex h-11 gap-0.5 overflow-hidden rounded-full border-2 border-gold bg-gold">
        {PARTS.map(([key, color, label]) => (
          <div key={key} className={`flex min-w-[3.25rem] items-center justify-center text-base font-extrabold ${color}`} style={{ flexGrow: counts[key], flexBasis: 0 }} title={`${label}: ${counts[key]} de ${rounds.length}`}>
            <span className="sr-only">{label} </span>
            {formatPercent(counts[key] / rounds.length, 0)}
          </div>
        ))}
      </div>
      <p className="mb-0 mt-2 text-center text-sm text-zinc-400">O que saiu nas últimas {rounds.length} rondas</p>
    </div>
  );
}
