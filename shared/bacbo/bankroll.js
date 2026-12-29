import { ODDS, TIE_REFUND } from './odds.js';
import { createRng } from './random.js';

const quantile = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];

/**
 * Simula muitas sessões iguais e resume o que acontece à banca.
 * Um empate devolve 90% e conta como falha (passa ao gale seguinte).
 */
export function simulateBankroll({ bankroll, baseBet, gales, entries, lossLimit = 0, sessions = 3000, seed = 1 }) {
  const rng = createRng(seed);
  const points = Math.min(40, entries);
  const paths = Array.from({ length: points + 1 }, () => new Float64Array(sessions));
  const finals = new Float64Array(sessions);
  const floor = lossLimit > 0 ? bankroll - lossLimit : 0;
  let losing = 0;
  let stopped = 0;
  let broke = 0;
  let entriesWon = 0;
  let entriesPlayed = 0;

  for (let s = 0; s < sessions; s++) {
    let money = bankroll;
    let open = true;
    paths[0][s] = money;
    let point = 1;
    for (let e = 1; e <= entries; e++) {
      if (open) {
        entriesPlayed++;
        for (let g = 0; g <= gales; g++) {
          const stake = baseBet * 2 ** g;
          // Nunca aposta mais do que tem, nem mais do que falta para o limite
          if (stake > money - floor + 1e-9) {
            open = false;
            break;
          }
          const x = rng();
          if (x < ODDS.Player) {
            money += stake;
            entriesWon++;
            break;
          }
          money -= x < ODDS.Player + ODDS.Tie ? stake * (1 - TIE_REFUND) : stake;
        }
        if (open && money - floor < baseBet) open = false;
        if (!open) {
          if (lossLimit > 0) stopped++;
          else broke++;
        }
      }
      while (point <= points && e >= Math.round((point * entries) / points)) paths[point++][s] = money;
    }
    finals[s] = money;
    if (money < bankroll - 1e-9) losing++;
  }

  const sortedFinals = Float64Array.from(finals).sort();
  return {
    bankroll,
    sessions,
    losingShare: losing / sessions,
    stoppedShare: stopped / sessions,
    brokeShare: broke / sessions,
    entryHitRate: entriesPlayed ? entriesWon / entriesPlayed : 0,
    mean: finals.reduce((a, b) => a + b, 0) / sessions,
    p10: quantile(sortedFinals, 0.1),
    median: quantile(sortedFinals, 0.5),
    p90: quantile(sortedFinals, 0.9),
    path: paths.map((values, i) => {
      const sorted = Float64Array.from(values).sort();
      return { entry: Math.round((i * entries) / points), p10: quantile(sorted, 0.1), median: quantile(sorted, 0.5), p90: quantile(sorted, 0.9) };
    }),
  };
}
