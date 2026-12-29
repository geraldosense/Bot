import { ODDS, OUTCOMES } from './odds.js';

export function countOutcomes(rounds) {
  const counts = { Player: 0, Banker: 0, Tie: 0 };
  for (const r of rounds) if (r.outcome in counts) counts[r.outcome]++;
  return counts;
}

/**
 * A mesa está dentro do normal? Teste do qui-quadrado com 2 graus de liberdade,
 * para o qual a probabilidade é exactamente exp(-x/2).
 */
export function fairness(rounds) {
  const counts = countOutcomes(rounds);
  const n = rounds.length;
  if (n < 45) return { n, counts, p: null, verdict: 'few' };
  const chi2 = OUTCOMES.reduce((sum, o) => sum + (counts[o] - n * ODDS[o]) ** 2 / (n * ODDS[o]), 0);
  const p = Math.exp(-chi2 / 2);
  return { n, counts, p, verdict: p < 0.01 ? 'unusual' : 'normal' };
}

/** Estrada grande: uma coluna por série de cor; empates marcados na última bola. */
export function bigRoad(rounds) {
  const columns = [];
  let pendingTies = 0;
  for (const r of rounds) {
    const column = columns[columns.length - 1];
    if (r.outcome === 'Tie') {
      if (column) column.cells[column.cells.length - 1].ties++;
      else pendingTies++;
      continue;
    }
    if (column && column.outcome === r.outcome) column.cells.push({ id: r.id, ties: 0 });
    else {
      columns.push({ outcome: r.outcome, cells: [{ id: r.id, ties: pendingTies }] });
      pendingTies = 0;
    }
  }
  return columns;
}

export function longestStreak(rounds) {
  return bigRoad(rounds).reduce((max, c) => Math.max(max, c.cells.length), 0);
}
