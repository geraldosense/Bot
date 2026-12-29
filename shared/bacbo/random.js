/** Gerador com semente (mulberry32): a mesma semente repete a mesma experiência. */
export function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeed() {
  return Math.floor(Math.random() * 4294967296);
}

const die = (rng) => 1 + Math.floor(rng() * 6);

export function rollRound(rng) {
  const player = die(rng) + die(rng);
  const banker = die(rng) + die(rng);
  const outcome = player > banker ? 'Player' : banker > player ? 'Banker' : 'Tie';
  return { player, banker, outcome };
}

/** Rondas de demonstração, da mais antiga para a mais recente. */
export function simulateRounds(count, seed) {
  const rng = createRng(seed);
  return Array.from({ length: count }, (_, i) => ({ id: `demo-${seed}-${i}`, ...rollRound(rng) }));
}
