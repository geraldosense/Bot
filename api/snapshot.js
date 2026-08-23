import { requireVipUser, sendJson, handleError } from '../server/vercelHttp.js';
import { getVipSnapshot } from '../server/vercelVip.js';
import { touchLastSeen } from '../server/auth/userStore.js';

export { config } from '../server/vercelHttp.js';

export default async function snapshotHandler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }
  try {
    const user = await requireVipUser(req);
    touchLastSeen(user.id).catch(() => {});
    const snapshot = await getVipSnapshot();
    return sendJson(res, 200, snapshot);
  } catch (err) {
    handleError(res, err);
  }
}
