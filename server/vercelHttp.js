import { verifyToken, sanitizeUser, isVipOrAbove, ensureAuthReady } from './auth/index.js';
import { findById } from './auth/userStore.js';

export const config = { maxDuration: 10 };

/** Reconstrói path completo a partir do catch-all Vercel (req.query.path) ou req.url */
export function resolveVercelPath(req, basePrefix = '') {
  const base = basePrefix.replace(/\/$/, '');
  const fromQuery = req.query?.path;

  if (Array.isArray(fromQuery) && fromQuery.length) {
    return `${base}/${fromQuery.map(decodeURIComponent).join('/')}`.replace(/\/+/g, '/');
  }
  if (typeof fromQuery === 'string' && fromQuery) {
    return `${base}/${decodeURIComponent(fromQuery)}`.replace(/\/+/g, '/');
  }

  let path = (req.url || '').split('?')[0];
  if (!path.startsWith('/')) path = `/${path}`;
  if (base && !path.startsWith(base)) {
    const trimmed = path.replace(/^\//, '');
    return trimmed ? `${base}/${trimmed}`.replace(/\/+/g, '/') : base;
  }
  return path;
}

export function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

export function parseBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return {};
}

export function getBearerToken(req) {
  const header = req.headers.authorization || req.headers.Authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
}

export async function requireVipUser(req) {
  await ensureAuthReady();
  const token = getBearerToken(req);
  if (!token) throw Object.assign(new Error('Não autenticado'), { status: 401 });

  const payload = verifyToken(token);
  if (!payload) throw Object.assign(new Error('Sessão expirada'), { status: 401 });

  const user = sanitizeUser(await findById(payload.sub));
  if (!user) throw Object.assign(new Error('Utilizador não encontrado'), { status: 401 });
  if (!isVipOrAbove(user)) {
    throw Object.assign(new Error('Acesso VIP necessário. Aguarda aprovação do admin.'), { status: 403 });
  }
  return user;
}

export function handleError(res, err) {
  console.error('[vercel]', err);
  const status = err.status || 500;
  const payload = { error: err.message || 'Erro interno do servidor' };
  if (err.code) payload.code = err.code;
  if (err.setupHint) payload.setupHint = err.setupHint;
  if (status === 503 && !payload.setupHint) {
    payload.setupHint =
      'Confirma SUPABASE_SERVICE_ROLE_KEY na Vercel e executa supabase/sense_bot_users.sql no Supabase.';
  }
  sendJson(res, status, payload);
}
