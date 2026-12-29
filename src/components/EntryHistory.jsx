import { useState } from 'react';
import { Check, History, X } from 'lucide-react';
import { PATTERNS } from '../../shared/bacbo/patterns.js';
import { COLORS } from '../utils/colors';
import { formatMoney } from '../utils/format';
import BetColorChip from './BetColorChip';

const PAGE = 20;
const FILTERS = [
  { id: 'all', label: 'Todos', on: 'bg-zinc-700' },
  { id: 'hit', label: 'Acertos', on: 'bg-emerald-600' },
  { id: 'miss', label: 'Falhas', on: 'bg-red-600' },
];

const formatTime = (value) => (value ? new Date(value).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '--:--');

function Row({ entry }) {
  const { hit } = entry;
  return (
    <li className={`relative grid grid-cols-[auto_1fr_auto] items-center gap-x-3 rounded-xl border px-3 py-2.5 pl-4 ${hit ? 'border-emerald-500/30 bg-emerald-950/20' : 'border-red-500/25 bg-red-950/15'}`}>
      <span className="absolute bottom-2 left-0 top-2 w-1 rounded-full" style={{ background: COLORS[entry.bet].gradient }} aria-hidden="true" />
      <div className="flex w-14 flex-col items-center gap-1">
        <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${hit ? 'bg-emerald-500' : 'bg-red-500'}`}>
          {hit ? <Check className="h-4 w-4 text-white" strokeWidth={3} /> : <X className="h-4 w-4 text-white" strokeWidth={3} />}
        </span>
        <span className={`text-[10px] font-black ${hit ? 'text-emerald-400' : 'text-red-400'}`}>{hit ? 'ACERTOU' : 'FALHOU'}</span>
      </div>
      <div className="min-w-0">
        <p className="m-0 mb-1.5 text-sm font-bold text-white">{entry.pattern}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          <BetColorChip outcome={entry.bet} />
          <span className="text-[10px] font-bold uppercase text-zinc-400">saiu</span>
          <BetColorChip outcome={entry.outcome} />
        </div>
      </div>
      <div className="text-right text-xs">
        <span className="text-zinc-400">{formatTime(entry.at)}</span>
        <strong className="mt-1 block text-zinc-200">{formatMoney(entry.net, { sign: true })}</strong>
      </div>
    </li>
  );
}

export default function EntryHistory({ entries, pattern, onPattern, roundCount }) {
  const [filter, setFilter] = useState('all');
  const [visible, setVisible] = useState(PAGE);
  const shown = entries.filter((e) => filter === 'all' || e.hit === (filter === 'hit'));
  const net = entries.reduce((sum, e) => sum + e.net, 0);

  return (
    <section
      className="rounded-2xl border border-emerald-900/50 p-3.5"
      style={{ background: 'linear-gradient(180deg, rgba(9,9,11,0.95) 0%, rgba(3,26,11,0.6) 50%, rgba(0,0,0,0.8) 100%)' }}
    >
      <h2 className="m-0 text-sm font-black uppercase tracking-wide text-white">Histórico de entradas</h2>
      <p className="m-0 mt-1 text-xs leading-relaxed text-zinc-400">
        O que cada padrão do PDF teria jogado, com 1 € fictício. São só {roundCount} rondas: acima ou abaixo do acaso, pode ser sorte.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
        <span className="inline-flex items-center gap-1 rounded-lg border border-zinc-700/50 bg-zinc-800/70 px-2 py-1 text-zinc-300">
          <History className="h-3 w-3" aria-hidden="true" /> {entries.length} entradas
        </span>
        <span className="rounded-lg border border-zinc-700/50 bg-zinc-800/70 px-2 py-1 text-zinc-300">Saldo fictício {formatMoney(net, { sign: true })}</span>
      </div>

      <label className="mt-3 block">
        <span className="sr-only">Padrão</span>
        <select
          value={pattern}
          onChange={(e) => {
            onPattern(e.target.value);
            setVisible(PAGE);
          }}
          className="h-11 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-white"
        >
          <option value="all">Todos os padrões</option>
          {PATTERNS.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </label>

      <div className="mb-3 mt-2 flex gap-1.5 rounded-lg border border-zinc-800/80 bg-zinc-900/80 p-0.5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => {
              setFilter(f.id);
              setVisible(PAGE);
            }}
            className={`min-h-10 flex-1 rounded-md text-[11px] font-black uppercase tracking-wide ${filter === f.id ? `${f.on} text-white` : 'text-zinc-400 hover:text-zinc-200'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {shown.length ? (
        <ul className="m-0 list-none space-y-1.5 p-0">
          {shown.slice(0, visible).map((e) => (
            <Row key={e.id} entry={e} />
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-zinc-400">Sem entradas com este filtro.</p>
      )}
      {visible < shown.length && (
        <button type="button" onClick={() => setVisible((v) => v + PAGE)} className="mt-3 min-h-11 w-full rounded-xl border border-emerald-500/30 text-sm font-bold text-emerald-300 hover:bg-emerald-950/40">
          Ver mais ({shown.length - visible})
        </button>
      )}
    </section>
  );
}
