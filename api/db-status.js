import { getDatabaseStatus } from '../server/auth/supabaseClient.js';
import { sendJson, handleError } from '../server/vercelHttp.js';

export { config } from '../server/vercelHttp.js';

export default async function dbStatusHandler(_req, res) {
  try {
    const status = await getDatabaseStatus();
    return sendJson(res, status.ping.ok ? 200 : 503, {
      ok: status.ping.ok,
      platform: 'vercel',
      storage: status.storage,
      usersTable: status.ping.ok,
      userCount: status.userCount,
      reason: status.ping.reason || null,
      setupHint: status.setupHint,
    });
  } catch (err) {
    handleError(res, err);
  }
}
