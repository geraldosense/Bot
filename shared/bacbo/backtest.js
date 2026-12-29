import { ODDS, TIE_PAYOUTS, TIE_REFUND } from './odds.js';
import { PATTERNS } from './patterns.js';
import { createRng, rollRound } from './random.js';

const MAX_RUNS = 8;
const Z95 = 1.96;

/** Intervalo de 95% (Wilson): onde a taxa verdadeira pode estar. */
export function wilson(hits, n) {
  if (!n) return { low: 0, high: 1 };
  const p = hits / n;
  const z2 = Z95 ** 2;
  const mid = p + z2 / (2 * n);
  const margin = Z95 * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n));
  return { low: Math.max(0, (mid - margin) / (1 + z2 / n)), high: Math.min(1, (mid + margin) / (1 + z2 / n)) };
}

/** Testa todos os padrões ronda a ronda. Cada aposta só conhece o passado. */
export function createBacktester(patterns = PATTERNS, onSettle = null) {
  const tallies = patterns.map(() => ({ bets: 0, hits: 0, ties: 0, net: 0 }));
  const baseline = { bets: 0, hits: 0, ties: 0, net: 0 };
  const runs = [];
  let color = null;
  let sinceTie = Infinity;
  let rounds = 0;

  const settle = (tally, bet, round, pattern = null) => {
    const before = tally.net;
    tally.bets++;
    if (round.outcome === 'Tie') tally.ties++;
    if (bet === round.outcome) {
      tally.hits++;
      // Nos dados ao vivo a soma pode faltar: usa-se o pagamento médio do empate
      tally.net += bet === 'Tie' ? TIE_PAYOUTS[round.player] ?? (ODDS.tieEdge + 1) / ODDS.Tie - 1 : 1;
    } else {
      tally.net -= bet !== 'Tie' && round.outcome === 'Tie' ? 1 - TIE_REFUND : 1;
    }
    if (pattern && onSettle) onSettle({ pattern, bet, round, net: tally.net - before });
  };

  return {
    push(round) {
      rounds++;
      settle(baseline, 'Player', round);
      if (color) {
        const other = color === 'Player' ? 'Banker' : 'Player';
        for (let i = 0; i < patterns.length; i++) {
          const pick = patterns[i].bet(runs, sinceTie);
          if (pick) settle(tallies[i], pick === 'tie' ? 'Tie' : pick === 'same' ? color : other, round, patterns[i]);
        }
      }
      if (round.outcome === 'Tie') {
        sinceTie = 1;
        return;
      }
      sinceTie++;
      if (round.outcome === color) runs[runs.length - 1]++;
      else {
        runs.push(1);
        if (runs.length > MAX_RUNS) runs.shift();
        color = round.outcome;
      }
    },
    result() {
      const summarize = (t, expected) => ({
        ...t,
        hitRate: t.bets ? t.hits / t.bets : null,
        edge: t.bets ? t.net / t.bets : null,
        expected,
        ...wilson(t.hits, t.bets),
      });
      return {
        rounds,
        baseline: summarize(baseline, ODDS.Player),
        patterns: patterns.map((p, i) => ({
          id: p.id,
          name: p.name,
          page: p.page,
          target: p.id === 'empate-vizinho' ? 'Tie' : 'color',
          ...summarize(tallies[i], p.id === 'empate-vizinho' ? ODDS.Tie : ODDS.Player),
        })),
      };
    },
  };
}

/** @param {{outcome:string,player?:number}[]} rounds da mais antiga para a mais recente */
export function backtestRounds(rounds) {
  const tester = createBacktester();
  for (const round of rounds) tester.push(round);
  return tester.result();
}

/**
 * Histórico das entradas que os padrões teriam feito, já com o resultado conhecido.
 * Da mais recente para a mais antiga; `net` é por 1 € fictício.
 */
export function entryHistory(rounds) {
  const entries = [];
  const tester = createBacktester(PATTERNS, ({ pattern, bet, round, net }) => {
    entries.push({ id: `${round.id}-${pattern.id}`, patternId: pattern.id, pattern: pattern.name, bet, outcome: round.outcome, at: round.at ?? null, hit: bet === round.outcome, net });
  });
  for (const round of rounds) tester.push(round);
  return entries.reverse();
}

export function backtestSimulated(count, seed, onProgress) {
  const rng = createRng(seed);
  const tester = createBacktester();
  const step = Math.max(1, Math.floor(count / 20));
  for (let i = 0; i < count; i++) {
    tester.push(rollRound(rng));
    if (onProgress && i % step === 0) onProgress(i / count);
  }
  return tester.result();
}
