import { SignalEngine } from './signalEngine.js';
import { CasinoDataProvider } from './casinoDataProvider.js';
import { senseSpotStore } from './senseSpotStore.js';

let runtimePromise = null;
let bootstrapPromise = null;
let lastSnapshot = null;
let lastSyncAt = 0;
let syncInFlight = null;

const SNAPSHOT_MAX_AGE_MS = Number(process.env.VIP_SNAPSHOT_MAX_AGE_MS) || 1200;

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
  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    const { engine, casino } = await getVipRuntime();
    scheduleBootstrap();

    await casino.sync({ light: true });
    lastSnapshot = {
      ...engine.getSnapshot(),
      syncedAt: new Date().toISOString(),
    };
    lastSyncAt = Date.now();
    return lastSnapshot;
  })();

  try {
    return await syncInFlight;
  } finally {
    syncInFlight = null;
  }
}

/** Sempre sincroniza se cache expirou — evita robô preso em fase antiga na Vercel */
export async function getVipSnapshot({ forceFresh = false } = {}) {
  const stale = !lastSnapshot || Date.now() - lastSyncAt >= SNAPSHOT_MAX_AGE_MS;
  if (forceFresh || stale) {
    return runVipSync();
  }
  return lastSnapshot;
}
