import { getDatabaseStatus } from '../server/auth/supabaseClient.js';
import { RoundsFeed } from '../server/roundsFeed.js';

export { config } from '../server/vercelHttp.js';

export default async function healthHandler(_req, res) {
  const [db, table] = await Promise.all([
    getDatabaseStatus().catch(() => null),
    new RoundsFeed().refresh(),
  ]);
  const ok = db?.ping?.ok === true;
  res.statusCode = ok ? 200 : 503;
  res.setHeader('Content-Type', 'application/json');
  res.end(
    JSON.stringify({
      status: ok ? 'ok' : 'degraded',
      platform: 'vercel',
      storage: db?.storage || 'unknown',
      usersTable: db?.ping?.ok ?? null,
      userCount: db?.userCount ?? null,
      table: table.status,
      rounds: table.rounds.length,
      setupHint: db?.setupHint || null,
    }),
  );
}
