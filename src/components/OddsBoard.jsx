import { ODDS } from '../../shared/bacbo/odds.js';
import { formatPercent } from '../utils/format';

function Side({ name, color, odds, align, won }) {
  return (
    <div className={`flex min-h-44 flex-col justify-center py-6 sm:min-h-56 ${color} ${align} ${won ? 'ring-4 ring-inset ring-gold-light' : ''}`}>
      <div className="text-3xl font-extrabold tracking-tight sm:text-6xl">{formatPercent(odds)}</div>
      <div className="mt-1 text-lg font-bold sm:text-2xl">{name}</div>
      <div className="mt-1 h-5 text-sm font-semibold text-gold-light">{won ? 'Última ronda' : ''}</div>
    </div>
  );
}

/** Hipóteses reais de qualquer ronda; `last` realça o último resultado, não o próximo */
export default function OddsBoard({ last }) {
  return (
    <section aria-label="Hipóteses em cada ronda" className="relative grid grid-cols-2 overflow-hidden rounded-3xl border-2 border-gold text-white">
      <Side name="Azul" color="bg-player" odds={ODDS.Player} align="pl-4 pr-12 text-left sm:pl-10" won={last === 'Player'} />
      <Side name="Vermelho" color="bg-banker" odds={ODDS.Banker} align="pl-12 pr-4 text-right sm:pr-10" won={last === 'Banker'} />
      <div className={`absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-4 bg-gold text-ink sm:h-40 sm:w-40 ${last === 'Tie' ? 'border-white' : 'border-zinc-950'}`}>
        <div className="text-xl font-extrabold tracking-tight sm:text-4xl">{formatPercent(ODDS.Tie)}</div>
        <div className="text-sm font-bold sm:text-lg">Empate</div>
        {last === 'Tie' && <div className="text-xs font-semibold">Última ronda</div>}
      </div>
    </section>
  );
}
