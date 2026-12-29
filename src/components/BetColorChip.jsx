import { COLORS } from '../utils/colors';

export default function BetColorChip({ outcome }) {
  const cfg = COLORS[outcome];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-black uppercase tracking-wide"
      style={{ color: cfg.hex, borderColor: `${cfg.hex}66`, background: `${cfg.hex}1c` }}
    >
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: cfg.gradient }} aria-hidden="true" />
      {cfg.bet}
    </span>
  );
}
