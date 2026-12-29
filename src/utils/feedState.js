/** Uma mesa de Bac Bo tem rondas a cada poucos segundos: 3 minutos sem nada é uma falha */
export const STALE_MS = 3 * 60_000;

export function feedState(feed, now = Date.now()) {
  if (feed.status !== 'live' || !feed.rounds.length) return { kind: feed.status === 'live' ? 'offline' : feed.status, last: null, age: null };
  const last = feed.rounds.at(-1);
  const at = Date.parse(last.at);
  const age = Number.isNaN(at) ? null : Math.max(0, now - at);
  return { kind: age !== null && age <= STALE_MS ? 'live' : 'stale', last, age };
}
