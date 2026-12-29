import { requireVipUser, sendJson, handleError, resolveVercelPath } from './vercelHttp.js';
import { RoundsFeed } from './roundsFeed.js';
import { touchLastSeen } from './auth/userStore.js';

const feed = new RoundsFeed();
const MAX_AGE_MS = 3000;

export async function handleVipRequest(req, res) {
  try {
    const path = resolveVercelPath(req, '/api');
    if ((req.method || 'GET') !== 'GET' || path !== '/api/rounds') {
      return sendJson(res, 404, { error: 'Rota API não encontrada' });
    }
    const user = await requireVipUser(req);
    touchLastSeen(user.id).catch(() => {});
    const age = feed.updatedAt ? Date.now() - Date.parse(feed.updatedAt) : Infinity;
    return sendJson(res, 200, age < MAX_AGE_MS ? feed.snapshot() : await feed.refresh());
  } catch (err) {
    handleError(res, err);
  }
}
