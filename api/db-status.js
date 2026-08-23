import { getDatabaseStatus } from '../server/auth/supabaseClient.js';
import { getCasinoHealth } from '../server/casinoSupabase.js';
import { sendJson, handleError } from '../server/vercelHttp.js';

export { config } from '../server/vercelHttp.js';

export default async function dbStatusHandler(_req, res) {
  try {
    const [status, casino] = await Promise.all([
      getDatabaseStatus(),
      getCasinoHealth().catch(() => null),
    ]);
    const casinoOk = casino?.active?.ok === true;
    const ok = status.ping.ok && casinoOk;
    return sendJson(res, ok ? 200 : 503, {
      ok,
      platform: 'vercel',
      storage: status.storage,
      usersTable: status.ping.ok,
      userCount: status.userCount,
      reason: status.ping.reason || null,
      setupHint: status.setupHint,
      casino: casino?.active
        ? {
            ok: casino.active.ok,
            source: casino.active.source,
            url: casino.active.url,
            rounds: casino.active.rounds,
          }
        : { ok: false },
    });
  } catch (err) {
    handleError(res, err);
  }
}
