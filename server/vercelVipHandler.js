import { requireVipUser, sendJson, handleError, resolveVercelPath } from './vercelHttp.js';
import { getVipSnapshot, runVipSync } from './vercelVip.js';
import { touchLastSeen } from './auth/userStore.js';

export async function handleVipRequest(req, res) {
  const path = resolveVercelPath(req, '/api');
  const method = req.method || 'GET';

  try {
    if (method === 'GET' && path === '/api/snapshot') {
      const user = await requireVipUser(req);
      touchLastSeen(user.id).catch(() => {});
      const snapshot = await getVipSnapshot({ forceFresh: true });
      return sendJson(res, 200, snapshot);
    }

    if (method === 'GET' && path === '/api/signals') {
      await requireVipUser(req);
      const snap = await getVipSnapshot({ forceFresh: true });
      return sendJson(res, 200, {
        current: snap.signal,
        history: snap.history,
        scoreboard: snap.scoreboard,
        monitoring: snap.monitoring,
        syncedAt: snap.syncedAt,
      });
    }

    if (method === 'GET' && path === '/api/scoreboard') {
      await requireVipUser(req);
      const snap = await getVipSnapshot();
      return sendJson(res, 200, snap.scoreboard);
    }

    if (method === 'GET' && path === '/api/rounds') {
      await requireVipUser(req);
      const snap = await getVipSnapshot();
      return sendJson(res, 200, snap.rounds || []);
    }

    if (method === 'POST' && path === '/api/analyze') {
      await requireVipUser(req);
      const snapshot = await runVipSync();
      return sendJson(res, 200, { ok: true, snapshot });
    }

    return sendJson(res, 404, { error: 'Rota API não encontrada' });
  } catch (err) {
    handleError(res, err);
  }
}
