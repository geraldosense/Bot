import test from 'node:test';
import assert from 'node:assert/strict';
import { ODDS, galeTable, galeCost } from '../shared/bacbo/odds.js';
import { PATTERNS } from '../shared/bacbo/patterns.js';
import { backtestRounds, backtestSimulated } from '../shared/bacbo/backtest.js';
import { simulateRounds } from '../shared/bacbo/random.js';
import { bigRoad, fairness } from '../shared/bacbo/stats.js';
import { simulateBankroll } from '../shared/bacbo/bankroll.js';
import { formatMoney } from '../src/utils/format.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`);
const rounds = (s) => [...s].map((c, id) => ({ id, outcome: { P: 'Player', B: 'Banker', T: 'Tie' }[c] }));

test('probabilidades iguais às publicadas para o Bac Bo', () => {
  near(ODDS.Player, 0.4437, 5e-5);
  near(ODDS.Tie, 0.1127, 5e-5);
  near(1 + ODDS.colorEdge, 0.9887, 5e-5);
  near(1 + ODDS.tieEdge, 0.9552, 5e-5);
});

test('três gales dão cerca de 90% de acerto ao acaso e custam 15 apostas', () => {
  const [, , , three] = galeTable(3);
  near(three.hitRate, 0.9042, 5e-5);
  assert.equal(galeCost(3), 15);
  assert.ok(three.expected < 0);
});

test('cada padrão dispara na sua própria forma', () => {
  for (const p of PATTERNS.filter((x) => x.example)) assert.ok(p.bet([9, ...p.example], Infinity), p.id);
});

test('parzinho aposta na cor oposta e ganha', () => {
  const r = backtestRounds(rounds('PBBPPB')).patterns.find((p) => p.id === 'parzinho');
  assert.deepEqual([r.bets, r.hits, r.net], [1, 1, 1]);
});

test('empate não quebra a série e devolve 90%', () => {
  const r = backtestRounds(rounds('PBBTPPT')).patterns.find((p) => p.id === 'parzinho');
  assert.equal(r.ties, 1);
  near(r.net, -0.1, 1e-9);
});

test('nenhum padrão bate o acaso em 1 milhão de rondas', () => {
  const { patterns } = backtestSimulated(1_000_000, 42);
  for (const p of patterns) {
    const se = Math.sqrt((p.expected * (1 - p.expected)) / p.bets);
    near(p.hitRate, p.expected, 4 * se);
  }
});

test('a mesma semente repete as mesmas rondas', () => {
  assert.deepEqual(simulateRounds(50, 7), simulateRounds(50, 7));
});

test('estrada grande agrupa cores e marca empates', () => {
  const road = bigRoad(rounds('PPTBP'));
  assert.deepEqual(road.map((c) => c.cells.length), [2, 1, 1]);
  assert.equal(road[0].cells[1].ties, 1);
});

test('mesa só de azuis é assinalada como fora do normal', () => {
  assert.equal(fairness(rounds('P'.repeat(100))).verdict, 'unusual');
  assert.equal(fairness(rounds('PB')).verdict, 'few');
});

test('banca nunca fica negativa e respeita o limite de perda', () => {
  const a = simulateBankroll({ bankroll: 100, baseBet: 5, gales: 3, entries: 200, sessions: 500 });
  assert.ok(a.p10 >= 0);
  const b = simulateBankroll({ bankroll: 100, baseBet: 5, gales: 3, entries: 200, lossLimit: 30, sessions: 500 });
  assert.ok(b.p10 >= 70 - 1e-9);
  assert.ok(b.path.every((p) => p.p10 >= 70 - 1e-9));
});

test('valores negativos mostram o sinal de menos', () => {
  assert.equal(formatMoney(-50, { sign: true }), '−50,00 €');
  assert.equal(formatMoney(50, { sign: true }), '+50,00 €');
});
