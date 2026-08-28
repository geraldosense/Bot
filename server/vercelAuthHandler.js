import {
  ensureAuthReady,
  ensureAdminSeeded,
  signToken,
  verifyToken,
  sanitizeUser,
} from './auth/index.js';
import {
  findByEmail,
  findById,
  verifyPassword,
  recordLogin,
  createUser,
  touchLastSeen,
} from './auth/userStore.js';
import { getBearerToken, sendJson, parseBody, handleError, resolveVercelPath } from './vercelHttp.js';

export async function handleAuthRequest(req, res) {
  const path = resolveVercelPath(req, '/api/auth');
  const method = req.method || 'GET';

  try {
    await ensureAuthReady();

    if (method === 'POST' && path === '/api/auth/login') {
      await ensureAdminSeeded();
      const { email, password } = parseBody(req);
      const raw = await findByEmail(email);
      if (!raw || !(await verifyPassword(raw, password))) {
        return sendJson(res, 401, { error: 'Email ou password incorretos' });
      }
      let user = sanitizeUser(raw);
      try {
        user = (await recordLogin(raw.id)) || user;
      } catch (err) {
        console.warn('[vercel] recordLogin:', err.message);
      }
      return sendJson(res, 200, { token: signToken(user), user });
    }

    if (method === 'POST' && path === '/api/auth/register') {
      await ensureAdminSeeded();
      const { email, password, name } = parseBody(req);
      if (!email || !password || !name) {
        return sendJson(res, 400, { error: 'Email, nome e password são obrigatórios' });
      }
      if (password.length < 6) {
        return sendJson(res, 400, { error: 'Password mínimo 6 caracteres' });
      }
      const user = await createUser({ email, password, name });
      let fresh = sanitizeUser(user);
      try {
        fresh = sanitizeUser((await recordLogin(user.id)) || fresh);
      } catch {
        /* ok */
      }
      return sendJson(res, 200, {
        token: signToken(fresh),
        user: fresh,
        message: 'Conta criada! Explora o site — os robôs ficam disponíveis após aprovação VIP.',
      });
    }

    if (method === 'GET' && path === '/api/auth/me') {
      const user = await authUser(req);
      let fresh = user;
      try {
        fresh = sanitizeUser((await touchLastSeen(user.id)) || user);
      } catch {
        /* ok */
      }
      return sendJson(res, 200, { user: fresh });
    }

    if (method === 'POST' && path === '/api/auth/presence') {
      const user = await authUser(req);
      let fresh = user;
      try {
        fresh = sanitizeUser((await touchLastSeen(user.id)) || user);
      } catch {
        /* ok */
      }
      return sendJson(res, 200, { ok: true, user: fresh });
    }

    return sendJson(res, 404, { error: 'Rota API não encontrada' });
  } catch (err) {
    handleError(res, err);
  }
}

async function authUser(req) {
  const token = getBearerToken(req);
  if (!token) throw Object.assign(new Error('Não autenticado'), { status: 401 });
  const payload = verifyToken(token);
  if (!payload) throw Object.assign(new Error('Sessão expirada'), { status: 401 });
  const user = sanitizeUser(await findById(payload.sub));
  if (!user) throw Object.assign(new Error('Utilizador não encontrado'), { status: 401 });
  return user;
}
