import { getDatabaseStatus } from '../server/auth/supabaseClient.js';
import { getCasinoHealth } from '../server/casinoSupabase.js';

export { config } from '../server/vercelHttp.js';

export default async function healthHandler(_req, res) {
  const [db, casino] = await Promise.all([
    getDatabaseStatus().catch(() => null),
    getCasinoHealth().catch(() => null),
  ]);
  const dbOk = db?.ping?.ok !== false;
  const casinoOk = casino?.active?.ok === true;
  res.statusCode = dbOk && casinoOk ? 200 : 503;
  res.setHeader('Content-Type', 'application/json');
  res.end(
    JSON.stringify({
      status: dbOk && casinoOk ? 'ok' : 'degraded',
      platform: 'vercel',
      storage: db?.storage || 'unknown',
      usersTable: db?.ping?.ok ?? null,
      userCount: db?.userCount ?? null,
      casino: casino?.active
        ? {
            ok: casino.active.ok,
            source: casino.active.source,
            url: casino.active.url,
            rounds: casino.active.rounds,
          }
        : { ok: false },
      setupHint: db?.setupHint || (!casinoOk ? 'Casino feed sem rounds — verifica CASINO_SUPABASE_URL' : null),
    }),
  );
}
