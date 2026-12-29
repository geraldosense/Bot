import { useEffect, useMemo, useState } from 'react';
import { entryHistory } from '../../shared/bacbo/backtest.js';
import { ODDS } from '../../shared/bacbo/odds.js';
import { PATTERNS } from '../../shared/bacbo/patterns.js';
import BigRoad from '../components/BigRoad';
import BottomNav from '../components/BottomNav';
import ColorChip from '../components/ColorChip';
import HelpNote from '../components/HelpNote';
import OddsBoard from '../components/OddsBoard';
import SharesBar from '../components/SharesBar';
import { useLiveRounds } from '../hooks/useLiveRounds';
import { feedState } from '../utils/feedState';
import { formatMoney, formatPercent } from '../utils/format';

const PAGE = 20;

const MESSAGE = {
  loading: 'A ligar à mesa.',
  offline: 'Sem ligação à mesa. A app volta a tentar sozinha.',
  unconfigured: 'Falta configurar a ligação à mesa no servidor.',
  locked: 'As rondas ao vivo abrem quando a tua conta for aprovada como VIP.',
};

const formatDateTime = (value) => new Date(value).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' });

export default function Dashboard() {
  const feed = useLiveRounds();
  const [pattern, setPattern] = useState('all');
  const [visible, setVisible] = useState(PAGE);
  const [now, setNow] = useState(Date.now);
  const { rounds } = feed;
  const state = feedState(feed, now);
  const live = state.kind === 'live';

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const history = useMemo(() => entryHistory(rounds), [rounds]);
  const entries = useMemo(
    () => (pattern === 'all' ? history : history.filter((e) => e.patternId === pattern)),
    [history, pattern],
  );
  const hits = entries.filter((e) => e.hit).length;
  const net = entries.reduce((sum, e) => sum + e.net, 0);
  // O que o acaso acertaria nas mesmas apostas
  const chance = entries.length ? entries.reduce((sum, e) => sum + ODDS[e.bet], 0) / entries.length : ODDS.Player;

  let status = MESSAGE[state.kind];
  if (live) status = `Ao vivo. Última ronda há ${Math.round(state.age / 1000)} s`;
  if (state.kind === 'stale') status = state.last.at ? `A mesa deixou de enviar rondas. Última: ${formatDateTime(state.last.at)}` : 'A mesa não indica a hora das rondas.';

  return (
    <>
      <main className="mx-auto max-w-3xl px-4 pb-32 pt-8">
        <h1 className="mb-2 mt-0 text-center text-5xl font-extrabold tracking-tight text-white sm:text-6xl">Bac Bo</h1>
        <p className="mb-4 mt-0 flex items-center justify-center gap-2 text-center text-sm font-semibold text-zinc-300">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${live ? 'bg-emerald-400' : 'bg-gold'}`} aria-hidden="true" />
          {status}
        </p>

        <OddsBoard last={live ? state.last.outcome : null} />
        <p className="mx-auto mb-5 mt-3 max-w-[58ch] text-center text-sm leading-relaxed text-zinc-400">
          Hipóteses da próxima ronda. São sempre estas, porque os dados não dependem do que já saiu.
        </p>

        {rounds.length > 0 && (
          <>
            <SharesBar rounds={rounds} />
            <section className="sheet mt-5 overflow-hidden" aria-label="Registo da mesa">
              <BigRoad rounds={rounds} minColumns={30} />
            </section>

            <h2 className="section-title mt-10">Histórico de entradas</h2>
            <p className="mb-0 mt-1 text-sm text-zinc-400">O que cada padrão do PDF teria jogado e o que saiu, com 1 € fictício.</p>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <dl className="m-0 flex flex-wrap gap-x-10 gap-y-3">
            {[
              ['Entradas', entries.length],
              ['Acerto', entries.length ? formatPercent(hits / entries.length) : '–'],
              ['Acerto ao acaso', formatPercent(chance)],
              ['Saldo fictício', formatMoney(net, { sign: true })],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-zinc-400">{label}</dt>
                <dd className="m-0 text-2xl font-extrabold text-white">{value}</dd>
              </div>
            ))}
          </dl>
          <label className="w-full sm:w-64">
            <span className="field-label">Padrão</span>
            <select
              className="field"
              value={pattern}
              onChange={(e) => {
                setPattern(e.target.value);
                setVisible(PAGE);
              }}
            >
              <option value="all">Todos os padrões</option>
              {PATTERNS.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </label>
        </div>

        <p className="mb-0 mt-4 max-w-[70ch] text-sm leading-relaxed text-zinc-400">
          São só {rounds.length} rondas: saldos positivos e negativos aparecem por sorte. A longo prazo, todos os padrões
          perdem cerca de 1% do que apostam nas cores e 4,5% no amarelo.
        </p>

        <div className="sheet mt-4 overflow-x-auto">
          {entries.length ? (
            <table className="w-full border-collapse text-left text-[13px] sm:text-sm">
              <thead>
                <tr className="border-b border-card-line text-ink-soft">
                  <th scope="col" className="hidden px-6 py-3 font-semibold sm:table-cell">Hora</th>
                  <th scope="col" className="py-3 pl-3 pr-1.5 font-semibold sm:px-6">Padrão</th>
                  <th scope="col" className="px-1.5 py-3 font-semibold">Jogou</th>
                  <th scope="col" className="px-1.5 py-3 font-semibold">Saiu</th>
                  <th scope="col" className="py-3 pl-1 pr-3 text-right font-semibold sm:px-6">Resultado</th>
                </tr>
              </thead>
              <tbody>
                {entries.slice(0, visible).map((e) => (
                  <tr key={e.id} className="border-b border-card-line last:border-b-0">
                      <td className="hidden whitespace-nowrap px-6 sm:table-cell">
                        {e.at ? new Date(e.at).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : '–'}
                      </td>
                    <th scope="row" className="py-3 pl-3 pr-1.5 font-semibold sm:px-6">{e.pattern}</th>
                    <td className="px-1.5"><ColorChip outcome={e.bet} /></td>
                    <td className="px-1.5"><ColorChip outcome={e.outcome} /></td>
                    <td className="whitespace-nowrap py-2 pl-1 pr-3 text-right sm:px-6">
                      <strong className="block">{e.hit ? 'Acertou' : 'Falhou'}</strong>
                      <span className="text-ink-soft">{formatMoney(e.net, { sign: true })}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="m-0 p-6 text-ink-soft">Este padrão não apareceu nestas rondas. Escolhe outro.</p>
          )}
        </div>
        {visible < entries.length && (
          <button type="button" className="btn-quiet mt-4 w-full" onClick={() => setVisible((v) => v + PAGE)}>
            Ver mais entradas
          </button>
        )}
          </>
        )}
        <HelpNote />
      </main>
      <BottomNav />
    </>
  );
}
