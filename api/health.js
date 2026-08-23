import { getDatabaseStatus } from '../server/auth/supabaseClient.js';

export { config } from '../server/vercelHttp.js';

export default async function healthHandler(_req, res) {
  const db = await getDatabaseStatus().catch(() => null);
  res.statusCode = db?.ping?.ok === false ? 503 : 200;
  res.setHeader('Content-Type', 'application/json');
  res.end(
    JSON.stringify({
      status: db?.ping?.ok === false ? 'degraded' : 'ok',
      platform: 'vercel',
      storage: db?.storage || 'unknown',
      usersTable: db?.ping?.ok ?? null,
      userCount: db?.userCount ?? null,
      setupHint: db?.setupHint || null,
    }),
  );
}
