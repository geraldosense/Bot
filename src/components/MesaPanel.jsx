import { motion } from 'framer-motion';
import { Satellite } from 'lucide-react';
import { ODDS } from '../../shared/bacbo/odds.js';
import { countOutcomes } from '../../shared/bacbo/stats.js';
import { COLORS } from '../utils/colors';
import { formatPercent } from '../utils/format';

function Zone({ outcome, last }) {
  const cfg = COLORS[outcome];
  const tie = outcome === 'Tie';
  const side = outcome === 'Player' ? 'rounded-2xl rounded-r-lg' : 'rounded-2xl rounded-l-lg';
  return (
    <div
      className={`flex flex-col items-center justify-center text-white ${
        tie ? 'h-[100px] w-[100px] shrink-0 rounded-full border-[3px] border-[#F5D76E] sm:h-[118px] sm:w-[118px]' : `h-[112px] min-w-0 flex-1 sm:h-[124px] ${side}`
      }`}
      style={{
        background: cfg.gradient,
        boxShadow: `${last ? '0 0 0 2px rgba(255,255,255,0.85), ' : ''}inset 0 2px 0 rgba(255,255,255,0.15), 0 4px 12px rgba(0,0,0,0.35)`,
      }}
    >
      <span className="text-[23px] font-black leading-none sm:text-[30px]" style={{ textShadow: '0 2px 5px rgba(0,0,0,0.5)' }}>
        {formatPercent(ODDS[outcome])}
      </span>
      <span className="mt-1.5 text-[11px] uppercase tracking-[0.1em] sm:text-[12px]" style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>
        {cfg.label}
      </span>
    </div>
  );
}

function SharesBar({ rounds }) {
  const counts = countOutcomes(rounds);
  return (
    <div className="px-4 pb-4">
      <div className="flex h-9 overflow-hidden rounded-full border border-white/15 text-sm font-black text-white">
        {['Player', 'Tie', 'Banker'].map((o) => (
          <div key={o} className="flex min-w-[3rem] items-center justify-center" style={{ flexGrow: counts[o], flexBasis: 0, background: COLORS[o].gradient }}>
            <span className="sr-only">{COLORS[o].bet} </span>
            {formatPercent(counts[o] / rounds.length, 0)}
          </div>
        ))}
      </div>
      <p className="m-0 mt-1.5 text-center text-[11px] text-white/60">O que saiu nas últimas {rounds.length} rondas</p>
    </div>
  );
}

function StatCards({ entries, hits, chance }) {
  const items = [
    ['ACERTOS', hits, 'text-emerald-400 border-emerald-500/25 bg-emerald-500/5'],
    ['FALHAS', entries - hits, 'text-red-400 border-red-500/25 bg-red-500/5'],
    ['ACERTO', entries ? formatPercent(hits / entries) : '–', 'text-amber-400 border-amber-500/25 bg-amber-500/5'],
    ['AO ACASO', formatPercent(chance), 'text-zinc-200 border-white/15 bg-white/5'],
  ];
  return (
    <div className="grid grid-cols-4 gap-2 px-4 pb-3">
      {items.map(([label, value, tone]) => (
        <div key={label} className={`flex min-h-[72px] flex-col items-center justify-center rounded-xl border px-1 text-center ${tone}`}>
          <p className="m-0 text-lg font-black leading-none sm:text-2xl">{value}</p>
          <p className="m-0 mt-1.5 text-[10px] font-bold tracking-wide text-white/60">{label}</p>
        </div>
      ))}
    </div>
  );
}

/** Painel verde da mesa. Mostra o que saiu e as hipóteses reais; não prevê a ronda seguinte. */
export default function MesaPanel({ live, status, last, rounds, entries, hits, chance }) {
  const cfg = last ? COLORS[last] : null;
  return (
    <section
      aria-label="Mesa"
      className="relative overflow-hidden rounded-3xl shadow-2xl shadow-black/50"
      style={{ background: 'radial-gradient(ellipse at 50% 0%, #0B3D1A 0%, #062A12 45%, #031A0B 100%)' }}
    >
      <div className="flex flex-col items-center gap-3 px-4 pb-5 pt-7 text-center">
        <h1 className="m-0 text-5xl font-black tracking-tight text-white sm:text-6xl">BAC BO</h1>
        <p className={`m-0 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold ${live ? 'border-red-500/30 bg-red-500/10 text-red-200' : 'border-amber-500/30 bg-amber-500/10 text-amber-200'}`}>
          <span className={`h-2 w-2 shrink-0 rounded-full ${live ? 'animate-pulse bg-red-500' : 'bg-amber-400'}`} aria-hidden="true" />
          {status}
        </p>
      </div>

      {rounds.length > 0 && <StatCards entries={entries} hits={hits} chance={chance} />}

      <div className="flex items-center justify-center gap-2 px-4 pb-2 pt-1 sm:gap-3">
        <Zone outcome="Player" last={last === 'Player'} />
        <Zone outcome="Tie" last={last === 'Tie'} />
        <Zone outcome="Banker" last={last === 'Banker'} />
      </div>
      <p className="m-0 px-6 pb-4 text-center text-[11px] leading-relaxed text-white/60">
        Hipóteses da próxima ronda: são sempre estas, saia o que sair.
      </p>
      {rounds.length > 0 && <SharesBar rounds={rounds} />}

      <div
        className="mx-3 mb-3 flex min-h-[180px] flex-col items-center justify-center rounded-2xl px-4 py-7 text-center"
        style={{ background: 'linear-gradient(180deg, #1E293B 0%, #0F172A 60%, #020617 100%)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06)' }}
      >
        {cfg ? (
          <motion.div key={rounds.at(-1).id} initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-3">
            <div className="h-20 w-20 rounded-full border-4 border-white/25 sm:h-24 sm:w-24" style={{ background: cfg.gradient, boxShadow: `0 0 32px ${cfg.glow}, inset 0 2px 8px rgba(255,255,255,0.25)` }} />
            <div>
              <p className="m-0 text-xs font-black uppercase tracking-[0.2em] text-white/70">Última ronda</p>
              <p className="m-0 text-xl font-black tracking-wider" style={{ color: cfg.hex }}>SAIU {cfg.bet}</p>
            </div>
          </motion.div>
        ) : (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: 'radial-gradient(circle at 30% 30%, #334155, #0F172A)' }}>
              <Satellite className="h-8 w-8 text-cyan-400" aria-hidden="true" />
            </div>
            <p className="m-0 mt-3 text-lg font-black uppercase tracking-[0.12em] text-white">À espera da mesa</p>
          </>
        )}
      </div>
    </section>
  );
}
