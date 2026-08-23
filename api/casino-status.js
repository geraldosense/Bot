import { getCasinoHealth } from '../server/casinoSupabase.js';
import { sendJson, handleError } from '../server/vercelHttp.js';

export { config } from '../server/vercelHttp.js';

export default async function casinoStatusHandler(_req, res) {
  try {
    const health = await getCasinoHealth();
    return sendJson(res, health.active?.ok ? 200 : 503, health);
  } catch (err) {
    handleError(res, err);
  }
}
