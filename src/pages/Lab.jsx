import { useEffect, useMemo, useState } from 'react';
import { backtestRounds } from '../../shared/bacbo/backtest.js';
import { ODDS } from '../../shared/bacbo/odds.js';
import { PATTERNS } from '../../shared/bacbo/patterns.js';
import { randomSeed } from '../../shared/bacbo/random.js';
import BottomNav from '../components/BottomNav';
import HelpNote from '../components/HelpNote';
import PatternShape from '../components/PatternShape';
import SiteHeader from '../components/SiteHeader';
import { useLiveRounds } from '../hooks/useLiveRounds';
import { useSimulation } from '../hooks/useSimulation';
import { formatNumber, formatPercent } from '../utils/format';

const SIZES = [10_000, 100_000, 1_000_000];
const BY_ID = Object.fromEntries(PATTERNS.map((p) => [p.id, p]));

/** Ponto = acerto medido; barra = margem de erro; linha = acaso */
function HitRange({ row, span }) {
  const x = (value) => `${Math.min(100, Math.max(0, 50 + ((value - row.expected) / span) * 50))}%`;
  if (!row.bets) return null;
  return (
    <svg className="block h-8 w-full" role="img" aria-label={`Entre ${formatPercent(row.low)} e ${formatPercent(row.high)}`}>
      <title>{`Acerto ${formatPercent(row.hitRate, 2)}; margem de ${formatPercent(row.low, 2)} a ${formatPercent(row.high, 2)}`}</title>
      <line x1="50%" x2="50%" y1="0" y2="32" stroke="#0E1D33" strokeWidth="1.5" />
      <line x1={x(row.low)} x2={x(row.high)} y1="16" y2="16" stroke="#4A5D78" strokeWidth="2" />
      <circle cx={x(row.hitRate)} cy="16" r="5.5" fill="#2456C7" stroke="#EDF2F8" strokeWidth="2" />
    </svg>
  );
}

function verdict(rows) {
  // 16 testes em simultâneo: exige 3 erros-padrão, senão a sorte passava por descoberta
  const tested = rows.filter((r) => r.bets >= 100);
  if (!tested.length) return 'Ainda há poucas apostas para tirar conclusões.';
  const above = tested.filter((r) => r.hitRate - r.expected > 3 * Math.sqrt((r.expected * (1 - r.expected)) / r.bets));
  const chance = 'Pode ser sorte: repete com outra amostra e vê se se mantém.';
  if (!above.length) return 'Nenhum padrão bateu o acaso de forma clara.';
  return `${above.map((r) => r.name).join(', ')} ${above.length > 1 ? 'ficaram' : 'ficou'} acima do acaso nesta amostra. ${chance}`;
}

export default function Lab() {
  const { running, progress, result, error, run } = useSimulation('backtest');
  const feed = useLiveRounds();
  const [count, setCount] = useState(1_000_000);
  const [source, setSource] = useState('simulated');

  useEffect(() => {
    run({ count: 1_000_000, seed: randomSeed() });
  }, [run]);

  const liveResult = useMemo(
    () => (source === 'live' && feed.rounds.length ? backtestRounds(feed.rounds) : null),
    [source, feed.rounds],
  );
  const shown = source === 'live' ? liveResult : result;
  const span = shown ? Math.max(0.004, ...shown.patterns.filter((r) => r.bets).map((r) => Math.max(r.high - r.expected, r.expected - r.low))) : 1;

  return (
    <>
      <SiteHeader />
      <main className="page">
        <h1 className="page-title">Os padrões do manual, postos à prova</h1>
        <p className="lead">
          Cada regra é jogada à risca, com dinheiro fictício, em rondas de dados justos. Se um padrão funcionasse, o seu
          ponto ficava à direita da linha do acaso.
        </p>

        <div className="mt-6 flex flex-wrap items-end gap-4">
          {feed.status === 'live' && (
            <label>
              <span className="field-label">Rondas usadas</span>
              <select className="field" value={source} onChange={(e) => setSource(e.target.value)}>
                <option value="simulated">Simuladas</option>
                <option value="live">Mesa ao vivo ({feed.rounds.length})</option>
              </select>
            </label>
          )}
          {source === 'simulated' && (
            <>
              <label>
                <span className="field-label">Tamanho do teste</span>
                <select className="field" value={count} onChange={(e) => setCount(Number(e.target.value))}>
                  {SIZES.map((n) => (
                    <option key={n} value={n}>
                      {formatNumber(n)} rondas
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" className="btn-primary" disabled={running} onClick={() => run({ count, seed: randomSeed() })}>
                {running ? `A testar, ${Math.round(progress * 100)}%` : 'Testar outra amostra'}
              </button>
            </>
          )}
        </div>
        {error && <p role="alert" className="mt-4 text-red-300">{error}</p>}

        {shown && (
          <section className="mt-8" aria-live="polite">
            <h2 className="section-title max-w-[60ch]">{verdict(shown.patterns)}</h2>
            <p className="mt-2 max-w-[70ch] text-sm text-zinc-400">
              {formatNumber(shown.rounds)} rondas{source === 'live' ? ' da mesa: a amostra é pequena, por isso as margens de erro são largas' : ' simuladas'}.
              Apostar sempre no azul acertou {formatPercent(shown.baseline.hitRate)} e devolveu {formatPercent(1 + shown.baseline.edge)}.
            </p>
            <div className="sheet mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-card-line text-ink-soft">
                    <th scope="col" className="px-4 py-3 font-semibold sm:px-6">Padrão</th>
                    <th scope="col" className="hidden w-[30%] px-2 py-3 text-center font-semibold sm:table-cell">Pior que o acaso | Melhor</th>
                    <th scope="col" className="px-2 py-3 text-right font-semibold">Acerto</th>
                    <th scope="col" className="hidden px-2 py-3 text-right font-semibold sm:table-cell">Apostas</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold sm:px-6">Por 100 €</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.patterns.map((row) => (
                    <tr key={row.id} className="border-b border-card-line last:border-b-0">
                      <th scope="row" className="px-4 py-3 font-normal sm:px-6">
                        <div className="flex items-center gap-4">
                          <div className="hidden w-[88px] shrink-0 md:block">
                            <PatternShape runs={BY_ID[row.id].example} />
                          </div>
                          <div>
                            <strong className="text-base">{row.name}</strong>
                            <span className="block max-w-[34ch] leading-snug text-ink-soft">
                              {BY_ID[row.id].rule} Página {row.page}.
                            </span>
                          </div>
                        </div>
                      </th>
                      <td className="hidden px-2 sm:table-cell"><HitRange row={row} span={span * 1.08} /></td>
                      <td className="whitespace-nowrap px-2 text-right">
                        {row.bets ? (
                          <>
                            <strong className="text-base">{formatPercent(row.hitRate)}</strong>
                            <span className="block text-ink-soft">acaso {formatPercent(row.expected)}</span>
                          </>
                        ) : (
                          'Não surgiu'
                        )}
                      </td>
                      <td className="hidden px-2 text-right sm:table-cell">{formatNumber(row.bets)}</td>
                      <td className="whitespace-nowrap px-4 text-right font-bold sm:px-6">
                        {row.bets ? `${row.edge > 0 ? '+' : ''}${formatNumber(row.edge * 100, 2)} €` : '–'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 max-w-[70ch] text-sm leading-relaxed text-zinc-400">
              “Por 100 €” é o ganho ou a perda por cada 100 € apostados. Com muitas rondas, as cores tendem para{' '}
              {formatNumber(ODDS.colorEdge * 100, 2)} € e o empate para {formatNumber(ODDS.tieEdge * 100, 2)} €. A barra
              mostra a margem de erro de 95%.
            </p>
          </section>
        )}
        <HelpNote />
      </main>
      <BottomNav />
    </>
  );
}
