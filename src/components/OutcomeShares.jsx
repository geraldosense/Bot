import { ODDS, OUTCOMES, OUTCOME_INFO } from '../../shared/bacbo/odds.js';
import { formatPercent } from '../utils/format';

const FILL = { Player: 'bg-player', Banker: 'bg-banker', Tie: 'bg-tie' };
const SCALE = 0.6; // a barra cheia representa 60%

/** O que saiu, comparado com o que os dados prevêem */
export default function OutcomeShares({ counts, total }) {
  return (
    <dl className="m-0 grid gap-4">
      {OUTCOMES.map((o) => {
        const share = total ? counts[o] / total : 0;
        return (
          <div key={o} title={`${counts[o]} de ${total} rondas`}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
              <dt className="font-bold">{OUTCOME_INFO[o].label}</dt>
              <dd className="m-0 text-ink-soft">
                <strong className="text-base text-ink">{formatPercent(share)}</strong> saiu, {formatPercent(ODDS[o])} esperado
              </dd>
            </div>
            <div className="relative h-3 bg-card-soft">
              <div className={`h-full rounded-r ${FILL[o]}`} style={{ width: `${Math.min(100, (share / SCALE) * 100)}%` }} />
              <div className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: `${(ODDS[o] / SCALE) * 100}%` }} />
            </div>
          </div>
        );
      })}
    </dl>
  );
}
