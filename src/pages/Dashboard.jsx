import { useMemo, useState } from 'react';
import { entryHistory } from '../../shared/bacbo/backtest.js';
import { ODDS } from '../../shared/bacbo/odds.js';
import { PATTERNS } from '../../shared/bacbo/patterns.js';
import { randomSeed, simulateRounds } from '../../shared/bacbo/random.js';
import BigRoad from '../components/BigRoad';
import BottomNav from '../components/BottomNav';
import ColorChip from '../components/ColorChip';
import HelpNote from '../components/HelpNote';
import SiteHeader from '../components/SiteHeader';
import { useLiveRounds } from '../hooks/useLiveRounds';
import { formatMoney, formatPercent } from '../utils/format';

const DEMO_ROUNDS = 300;
const PAGE = 20;

const SOURCE_NOTE = {
  loading: 'A ligar à mesa. Enquanto isso, vês rondas simuladas.',
  offline: 'Sem ligação à mesa ao vivo. Estas rondas são simuladas.',
  unconfigured: 'A mesa ao vivo não está configurada. Estas rondas são simuladas.',
  locked: 'Rondas simuladas. A mesa ao vivo abre quando a tua conta for aprovada como VIP.',
};

export default function Dashboard() {
  const feed = useLiveRounds();
  const [seed, setSeed] = useState(randomSeed);
  const [pattern, setPattern] = useState('all');
  const [visible, setVisible] = useState(PAGE);
  const demo = useMemo(() => simulateRounds(DEMO_ROUNDS, seed), [seed]);
  const live = feed.status === 'live';
  const rounds = live ? feed.rounds : demo;

  const history = useMemo(() => entryHistory(rounds), [rounds]);
  const entries = useMemo(
    () => (pattern === 'all' ? history : history.filter((e) => e.patternId === pattern)),
    [history, pattern],
  );
  const hits = entries.filter((e) => e.hit).length;
  const net = entries.reduce((sum, e) => sum + e.net, 0);
  // O que o acaso acertaria nas mesmas apostas
  const chance = entries.length ? entries.reduce((sum, e) => sum + ODDS[e.bet], 0) / entries.length : ODDS.Player;

  return (
    <>
      <SiteHeader>
        <span className={`rounded-md px-3 py-1.5 text-sm font-bold ${live ? 'bg-emerald-300 text-ink' : 'bg-zinc-800 text-zinc-300'}`}>
          {live ? 'Mesa ao vivo' : 'Demonstração'}
        </span>
      </SiteHeader>

      <main className="page">
        <h1 className="page-title">Histórico de entradas</h1>
        <p className="lead">
          O que cada padrão do manual teria jogado e o que saiu, com 1 € fictício por entrada. Serve para avaliar os
          padrões, não para escolher a próxima aposta.
        </p>

        <section className="sheet mt-6 overflow-hidden" aria-label="Rondas da mesa">
          <BigRoad rounds={rounds} />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-card-line px-4 py-3 text-sm sm:px-6">
            <span className="text-ink-soft">Hipóteses em qualquer ronda:</span>
            {['Player', 'Tie', 'Banker'].map((o) => (
              <span key={o} className="flex items-center gap-2">
                <ColorChip outcome={o} /> <strong>{formatPercent(ODDS[o])}</strong>
              </span>
            ))}
          </div>
        </section>

        {!live && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <p className="m-0 max-w-[60ch] text-sm text-zinc-400">{SOURCE_NOTE[feed.status]}</p>
            <button type="button" className="btn-quiet" onClick={() => setSeed(randomSeed())}>
              Simular outra mesa
            </button>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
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
                  {live && <th scope="col" className="hidden px-6 py-3 font-semibold sm:table-cell">Hora</th>}
                  <th scope="col" className="py-3 pl-3 pr-1.5 font-semibold sm:px-6">Padrão</th>
                  <th scope="col" className="px-1.5 py-3 font-semibold">Jogou</th>
                  <th scope="col" className="px-1.5 py-3 font-semibold">Saiu</th>
                  <th scope="col" className="py-3 pl-1 pr-3 text-right font-semibold sm:px-6">Resultado</th>
                </tr>
              </thead>
              <tbody>
                {entries.slice(0, visible).map((e) => (
                  <tr key={e.id} className="border-b border-card-line last:border-b-0">
                    {live && (
                      <td className="hidden whitespace-nowrap px-6 sm:table-cell">
                        {e.at ? new Date(e.at).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : '–'}
                      </td>
                    )}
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
        <HelpNote />
      </main>
      <BottomNav />
    </>
  );
}
