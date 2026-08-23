import { SignalEngine } from './signalEngine.js';
import { CasinoDataProvider } from './casinoDataProvider.js';
import { senseSpotStore } from './senseSpotStore.js';

let runtimePromise = null;
let bootstrapPromise = null;
let lastSnapshot = null;
let lastSyncAt = 0;

export function getVipRuntime() {
  if (!runtimePromise) {
    runtimePromise = (async () => {
      const engine = new SignalEngine(() => {});
      const casino = new CasinoDataProvider({
        onRounds: (rounds, meta) => engine.setCasinoRounds(rounds, meta),
        onSignal: (signal, meta) => engine.setCasinoSignal(signal, meta),
        onStatus: (status) => engine.setCasinoStatus(status),
        onSyncScoreboard: (data) => engine.syncScoreboardData(data),
      });
      return { engine, casino };
    })();
  }
  return runtimePromise;
}

function scheduleBootstrap() {
  if (bootstrapPromise) return bootstrapPromise;
  bootstrapPromise = (async () => {
    const { engine } = await getVipRuntime();
    await senseSpotStore.init().catch((err) => {
      console.warn('[vercel-vip] senseSpot init:', err.message);
    });
    await engine.bootstrapHistory().catch((err) => {
      console.warn('[vercel-vip] bootstrap history:', err.message);
    });
  })();
  return bootstrapPromise;
}

export async function runVipSync() {
  const now = Date.now();
  if (lastSnapshot && now - lastSyncAt < 1000) {
    return lastSnapshot;
  }

  const { engine, casino } = await getVipRuntime();
  scheduleBootstrap();

  await casino.sync({ light: true });
  lastSnapshot = engine.getSnapshot();
  lastSyncAt = Date.now();
  return lastSnapshot;
}

export async function getVipSnapshot() {
  if (lastSnapshot) return lastSnapshot;
  return runVipSync();
}
