import { useEffect, useMemo, useState } from 'react';
import { entryHistory } from '../../shared/bacbo/backtest.js';
import { ODDS } from '../../shared/bacbo/odds.js';
import BottomNav from '../components/BottomNav';
import EntryHistory from '../components/EntryHistory';
import HelpNote from '../components/HelpNote';
import HistoryGrid from '../components/HistoryGrid';
import MesaPanel from '../components/MesaPanel';
import { useLiveRounds } from '../hooks/useLiveRounds';
import { feedState } from '../utils/feedState';

const MESSAGE = {
  loading: 'A ligar à mesa',
  offline: 'Sem ligação à mesa. A tentar de novo',
  unconfigured: 'Falta configurar a ligação à mesa',
  locked: 'A mesa abre quando a tua conta for VIP',
};

function statusText({ kind, last, age }) {
  if (kind === 'live') return `Ao vivo. Última ronda há ${Math.round(age / 1000)} s`;
  if (kind !== 'stale') return MESSAGE[kind];
  if (!last.at) return 'A mesa não indica a hora das rondas';
  return `A mesa deixou de enviar rondas. Última: ${new Date(last.at).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' })}`;
}

export default function Dashboard() {
  const feed = useLiveRounds();
  const [pattern, setPattern] = useState('all');
  const [now, setNow] = useState(Date.now);
  const { rounds } = feed;
  const state = feedState(feed, now);
  const live = state.kind === 'live';

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const history = useMemo(() => entryHistory(rounds), [rounds]);
  const entries = useMemo(() => (pattern === 'all' ? history : history.filter((e) => e.patternId === pattern)), [history, pattern]);
  // O que o acaso acertaria nas mesmas apostas
  const chance = entries.length ? entries.reduce((sum, e) => sum + ODDS[e.bet], 0) / entries.length : ODDS.Player;

  return (
    <div className="min-h-screen pb-28" style={{ background: 'radial-gradient(ellipse at 50% 0%, #0A1F0A 0%, #050505 50%, #000 100%)' }}>
      <main className="mx-auto max-w-lg space-y-4 px-3 pt-3">
        <MesaPanel
          live={live}
          status={statusText(state)}
          last={live ? state.last.outcome : null}
          rounds={rounds}
          entries={entries.length}
          hits={entries.filter((e) => e.hit).length}
          chance={chance}
        />
        {rounds.length > 0 && (
          <>
            <EntryHistory entries={entries} pattern={pattern} onPattern={setPattern} roundCount={rounds.length} />
            <HistoryGrid rounds={rounds} />
          </>
        )}
        <HelpNote />
      </main>
      <BottomNav />
    </div>
  );
}
