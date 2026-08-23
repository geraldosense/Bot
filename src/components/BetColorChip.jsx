import { getColorConfig } from '../utils/bacBoStats';

/**
 * Chip profissional — AZUL / VERMELHO / EMPATE (Evolution Bac Bo)
 */
export default function BetColorChip({
  zone,
  bet,
  size = 'md',
  showEmoji = true,
  className = '',
}) {
  const resolvedZone = zone || bet?.zone;
  const cfg = resolvedZone ? getColorConfig(resolvedZone) : null;
  if (!cfg && !bet) return null;

  const label = bet?.label || cfg?.bet;
  const emoji = bet?.emoji || cfg?.emoji;
  const hex = bet?.hex || cfg?.hex;
  const gradient = cfg?.gradient;
  const glow = cfg?.glow;

  const pad = size === 'sm' ? 'px-2 py-0.5 text-[9px]' : 'px-2.5 py-1 text-[10px]';
  const weight = size === 'lg' ? 'text-xs sm:text-sm' : '';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-black uppercase tracking-wide border ${pad} ${weight} ${className}`}
      style={{
        color: hex,
        borderColor: `${hex}66`,
        background: gradient
          ? `linear-gradient(135deg, ${hex}22 0%, ${hex}10 100%)`
          : `${hex}18`,
        boxShadow: glow ? `0 0 12px ${glow}` : undefined,
      }}
    >
      {showEmoji && emoji ? <span aria-hidden>{emoji}</span> : null}
      <span>{label}</span>
    </span>
  );
}

export function BetColorAccentBar({ zone, bet, className = '' }) {
  const resolvedZone = zone || bet?.zone;
  const cfg = resolvedZone ? getColorConfig(resolvedZone) : null;
  if (!cfg) return null;

  return (
    <span
      className={`absolute left-0 top-2 bottom-2 w-1 rounded-full ${className}`}
      style={{
        background: cfg.gradient,
        boxShadow: `0 0 10px ${cfg.glow}`,
      }}
      aria-hidden
    />
  );
}
