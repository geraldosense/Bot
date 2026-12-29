import { OUTCOME_INFO } from '../../shared/bacbo/odds.js';

const DOT = {
  Player: 'border-[3px] border-player',
  Banker: 'bg-banker',
  Tie: 'bg-tie',
};

/** No Bac Bo o empate é o amarelo */
export default function ColorChip({ outcome }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className={`h-3.5 w-3.5 shrink-0 rounded-full ${DOT[outcome]}`} aria-hidden="true" />
      {OUTCOME_INFO[outcome].label}
    </span>
  );
}
