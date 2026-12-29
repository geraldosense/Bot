import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ODDS } from '../../shared/bacbo/odds.js';
import { randomSeed, simulateRounds } from '../../shared/bacbo/random.js';
import { fairness, longestStreak } from '../../shared/bacbo/stats.js';
import BigRoad from '../components/BigRoad';
import BottomNav from '../components/BottomNav';
import HelpNote from '../components/HelpNote';
import OutcomeShares from '../components/OutcomeShares';
import SiteHeader from '../components/SiteHeader';
import { useLiveRounds } from '../hooks/useLiveRounds';
import { formatPercent } from '../utils/format';

const DEMO_ROUNDS = 200;

const SOURCE_NOTE = {
  loading: 'A ligar à mesa. Enquanto isso, vês rondas simuladas.',
  offline: 'Sem ligação à mesa ao vivo. Estas rondas são simuladas com dados justos.',
  unconfigured: 'A mesa ao vivo não está configurada. Estas rondas são simuladas com dados justos.',
  locked: 'Rondas simuladas com dados justos. A mesa ao vivo abre quando a tua conta for aprovada como VIP.',
};

const VERDICT = {
  few: 'Ainda há poucas rondas para avaliar a mesa.',
  normal: 'Desvios deste tamanho são normais: a mesa comporta-se como dados justos.',
  unusual: 'Desvio raro nesta amostra. Pode acontecer por acaso; confirma com mais rondas antes de tirar conclusões.',
};

export default function Dashboard() {
  const feed = useLiveRounds();
  const [seed, setSeed] = useState(randomSeed);
  const demo = useMemo(() => simulateRounds(DEMO_ROUNDS, seed), [seed]);
  const live = feed.status === 'live';
  const rounds = live ? feed.rounds : demo;
  const table = useMemo(() => ({ ...fairness(rounds), streak: longestStreak(rounds) }), [rounds]);

  return (
    <>
      <SiteHeader>
        <span className={`rounded-md px-3 py-1.5 text-sm font-bold ${live ? 'bg-emerald-300 text-ink' : 'bg-zinc-800 text-zinc-300'}`}>
          {live ? 'Mesa ao vivo' : 'Demonstração'}
        </span>
      </SiteHeader>

      <main className="page">
        <h1 className="page-title">Cada ronda começa do zero</h1>
        <p className="lead">
          Os dados não se lembram da ronda anterior. Seja qual for o desenho no registo, a próxima tem sempre as mesmas
          hipóteses.
        </p>

        <section className="sheet mt-6 overflow-hidden" aria-label="Mesa">
          <div className="grid grid-cols-3 border-b border-card-line">
            {[
              ['Azul', ODDS.Player, 'bg-player'],
              ['Empate', ODDS.Tie, 'bg-tie'],
              ['Vermelho', ODDS.Banker, 'bg-banker'],
            ].map(([label, odds, color]) => (
              <div key={label} className="border-l border-card-line px-3 py-4 first:border-l-0 sm:px-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-ink-soft">
                  <span className={`h-2.5 w-2.5 rounded-full ${color}`} aria-hidden="true" />
                  {label}
                </div>
                <div className="mt-1 text-2xl font-extrabold tracking-tight sm:text-4xl">{formatPercent(odds)}</div>
              </div>
            ))}
          </div>
          <BigRoad rounds={rounds} />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-card-line px-4 py-3 text-sm text-ink-soft sm:px-6">
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded-full border-[3px] border-player" aria-hidden="true" /> Azul
            </span>
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded-full bg-banker" aria-hidden="true" /> Vermelho
            </span>
            <span className="flex items-center gap-2">
              <span className="block h-0.5 w-5 -rotate-45 bg-ink" aria-hidden="true" /> Empate a seguir
            </span>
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

        <div className="mt-10 grid gap-8 md:grid-cols-[3fr_2fr]">
          <section>
            <h2 className="section-title">O que saiu e o que era esperado</h2>
            <div className="sheet mt-4 p-5 sm:p-6">
              <OutcomeShares counts={table.counts} total={table.n} />
              <p className="mb-0 mt-5 text-sm leading-relaxed text-ink-soft">
                {table.n} rondas; a maior série teve {table.streak} da mesma cor. {VERDICT[table.verdict]} A linha escura
                marca o valor esperado.
              </p>
            </div>
          </section>

          <section>
            <h2 className="section-title">Experimenta sem dinheiro</h2>
            <p className="mt-4 leading-relaxed text-zinc-400">
              Testa os padrões do manual em um milhão de rondas e vê se algum acerta mais do que o acaso.
            </p>
            <Link to="/Lab" className="btn-primary mt-4 w-full no-underline">
              Testar padrões
            </Link>
            <p className="mt-6 leading-relaxed text-zinc-400">
              Simula milhares de sessões e vê o que os gales fazem à banca.
            </p>
            <Link to="/Banca" className="btn-quiet mt-4 w-full no-underline">
              Simular banca
            </Link>
          </section>
        </div>
        <HelpNote />
      </main>
      <BottomNav />
    </>
  );
}
