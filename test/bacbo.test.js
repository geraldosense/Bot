import test from 'node:test';
import assert from 'node:assert/strict';
import { ODDS, galeTable, galeCost } from '../shared/bacbo/odds.js';
import { PATTERNS } from '../shared/bacbo/patterns.js';
import { backtestRounds, backtestSimulated, entryHistory } from '../shared/bacbo/backtest.js';
import { simulateRounds } from '../shared/bacbo/random.js';
import { bigRoad, fairness } from '../shared/bacbo/stats.js';
import { siteReport } from '../src/utils/siteReport.js';
import { feedState } from '../src/utils/feedState.js';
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

test('histórico só tem entradas com resultado e bate certo com o teste', () => {
  const data = simulateRounds(2000, 9);
  const entries = entryHistory(data);
  const { patterns } = backtestRounds(data);
  assert.equal(entries.length, patterns.reduce((n, p) => n + p.bets, 0));
  assert.equal(entries.filter((e) => e.hit).length, patterns.reduce((n, p) => n + p.hits, 0));
  assert.ok(entries.every((e) => e.outcome));
});

test('tabela de gestão calcula percentagens sobre as contas', () => {
  const now = Date.parse('2026-12-29T12:00:00Z');
  const rows = siteReport(
    [
      { role: 'vip', createdAt: '2026-12-28T12:00:00Z', lastSeenAt: '2026-12-29T11:00:00Z', activity: { online: true } },
      { role: 'member', createdAt: '2026-01-01T12:00:00Z', lastSeenAt: null },
    ],
    1,
    now,
  );
  const share = Object.fromEntries(rows.map((r) => [r.id, r.share]));
  assert.deepEqual([share.online, share.vip, share.member, share.never], [0.5, 0.5, 0.5, 0.5]);
  assert.equal(siteReport([], 0, now).every((r) => r.share === null), true);
});

test('valores negativos mostram o sinal de menos', () => {
  assert.equal(formatMoney(-50, { sign: true }), '−50,00 €');
  assert.equal(formatMoney(50, { sign: true }), '+50,00 €');
});

test('só diz ao vivo quando chegam rondas recentes', () => {
  const now = Date.parse('2026-12-29T12:00:00Z');
  const feed = (at) => ({ status: 'live', rounds: [{ id: 1, outcome: 'Tie', at }] });
  assert.equal(feedState(feed('2026-12-29T11:59:30Z'), now).kind, 'live');
  assert.equal(feedState(feed('2026-12-29T11:50:00Z'), now).kind, 'stale');
  assert.equal(feedState({ status: 'live', rounds: [] }, now).kind, 'offline');
  assert.equal(feedState({ status: 'unconfigured', rounds: [] }, now).kind, 'unconfigured');
});
