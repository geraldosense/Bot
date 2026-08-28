import { sendJson, getBearerToken, parseBody, handleError, resolveVercelPath } from './vercelHttp.js';
import {
  ensureAuthReady,
  ensureAdminSeeded,
  refreshAuthStore,
  verifyToken,
  sanitizeUser,
  hasPermission,
  ROLES,
} from './auth/index.js';
import { isManagerOrAbove, isVipOrAbove } from './auth/roleHierarchy.js';
import { getDatabaseStatus, getSupabaseSetupHint } from './auth/supabaseClient.js';
import {
  findById,
  listUsers,
  getStorageMode,
  getAccountStats,
  approveVip,
  revokeVip,
  listVipRequests,
  requestVipPromotion,
  rejectVipRequest,
  requestVipRevocation,
  listVipRevocationRequests,
  approveVipRevocation,
  rejectVipRevocationRequest,
  promoteToAdmin,
  demoteAdmin,
  updateAdminPermissions,
  promoteToManager,
  demoteManager,
} from './auth/userStore.js';

function enrichUsersWithActivity(users) {
  const now = Date.now();
  const onlineMs = 5 * 60 * 1000;
  const iaActiveMs = 90 * 1000;
  return users
    .filter((u) => u.role !== ROLES.SUPER_ADMIN)
    .map((u) => {
      const lastSeenMs = u.lastSeenAt ? new Date(u.lastSeenAt).getTime() : 0;
      const online = lastSeenMs > 0 && now - lastSeenMs <= onlineMs;
      const usingIa = isVipOrAbove(u) && lastSeenMs > 0 && now - lastSeenMs <= iaActiveMs;
      return {
        ...u,
        activity: {
          online,
          usingIa,
          iaConnections: usingIa ? 1 : 0,
          iaLastSeen: usingIa ? u.lastSeenAt : null,
          lastLoginAt: u.lastLoginAt || null,
          lastSeenAt: u.lastSeenAt || null,
        },
      };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function listIaActiveFromUsers(users) {
  return users
    .filter((u) => u.activity?.usingIa)
    .map((u) => ({
      userId: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      connections: 1,
      lastSeen: u.lastSeenAt,
    }));
}

async function getAuthUser(req) {
  await ensureAuthReady();
  const token = getBearerToken(req);
  if (!token) throw Object.assign(new Error('Não autenticado'), { status: 401 });
  const payload = verifyToken(token);
  if (!payload) throw Object.assign(new Error('Sessão expirada'), { status: 401 });
  const user = sanitizeUser(await findById(payload.sub));
  if (!user) throw Object.assign(new Error('Utilizador não encontrado'), { status: 401 });
  return user;
}

function assertManager(user) {
  if (!isManagerOrAbove(user)) {
    throw Object.assign(new Error('Acesso Proprietário ou Gerente necessário'), { status: 403 });
  }
}

function assertSuperAdmin(user) {
  if (user.role !== ROLES.SUPER_ADMIN) {
    throw Object.assign(new Error('Acesso Proprietário necessário'), { status: 403 });
  }
}

function assertPermission(user, permission) {
  if (!hasPermission(user, permission)) {
    throw Object.assign(new Error('Sem permissão para esta ação'), { status: 403 });
  }
}

function resolveAdminPath(req) {
  const pathParam = req.query?.path;
  if (pathParam != null && pathParam !== '') {
    const tail = Array.isArray(pathParam) ? pathParam.join('/') : String(pathParam);
    return `/api/admin/${tail.replace(/^\/+/, '')}`;
  }
  return resolveVercelPath(req, '/api/admin');
}

function userIdFrom(path, action) {
  const m = path.match(new RegExp(`^/api/admin/users/([^/]+)${action}$`));
  return m?.[1];
}

function idFromPromote(path, prefix) {
  const m = path.match(new RegExp(`^/api/admin/${prefix}/([^/]+)$`));
  return m?.[1];
}

async function ensureStorageReady() {
  if (getStorageMode() !== 'unavailable') return;

  await refreshAuthStore();
  if (getStorageMode() !== 'unavailable') return;

  const db = await getDatabaseStatus();
  const err = new Error('Base de dados não configurada. Contacta o administrador do site.');
  err.status = 503;
  err.code = 'DB_UNAVAILABLE';
  err.setupHint = db.setupHint || getSupabaseSetupHint(db.ping);
  throw err;
}

export async function handleAdminRequest(req, res) {
  const path = resolveAdminPath(req);
  const method = req.method || 'GET';
  const body = method === 'GET' ? {} : parseBody(req);

  try {
    await ensureAuthReady();
    await ensureAdminSeeded();

    if (method === 'GET' && path === '/api/admin/status') {
      const user = await getAuthUser(req);
      assertManager(user);
      const db = await getDatabaseStatus();
      return sendJson(res, 200, {
        storage: getStorageMode(),
        db,
        role: user.role,
        isOwner: user.role === ROLES.SUPER_ADMIN,
      });
    }

    await ensureStorageReady();

    if (method === 'GET' && path === '/api/admin/overview') {
      const user = await getAuthUser(req);
      assertManager(user);
      const allUsers = (await listUsers()).map(sanitizeUser);
      const users = enrichUsersWithActivity(allUsers);
      const iaActive = listIaActiveFromUsers(users);
      return sendJson(res, 200, {
        stats: {
          ...(await getAccountStats()),
          onlineNow: users.filter((u) => u.activity.online).length,
          iaActiveNow: iaActive.length,
          iaConnections: iaActive.length,
        },
        users,
        iaActive,
        storage: getStorageMode(),
      });
    }

    if (method === 'GET' && path === '/api/admin/users') {
      const user = await getAuthUser(req);
      assertManager(user);
      const allUsers = (await listUsers()).map(sanitizeUser);
      return sendJson(res, 200, { users: enrichUsersWithActivity(allUsers) });
    }

    if (method === 'GET' && path === '/api/admin/active-users') {
      const user = await getAuthUser(req);
      assertPermission(user, 'can_view_active_users');
      const allUsers = enrichUsersWithActivity((await listUsers()).map(sanitizeUser));
      const iaActive = listIaActiveFromUsers(allUsers);
      return sendJson(res, 200, {
        count: iaActive.length,
        users: iaActive,
        totalConnections: iaActive.length,
      });
    }

    if (method === 'GET' && path === '/api/admin/vip-requests') {
      const user = await getAuthUser(req);
      assertManager(user);
      return sendJson(res, 200, { requests: await listVipRequests() });
    }

    if (method === 'GET' && path === '/api/admin/vip-revocation-requests') {
      const user = await getAuthUser(req);
      assertManager(user);
      return sendJson(res, 200, { requests: await listVipRevocationRequests() });
    }

    if (method === 'GET' && path === '/api/admin/members') {
      const user = await getAuthUser(req);
      assertPermission(user, 'can_request_vip');
      const members = (await listUsers()).filter((u) => u.role === ROLES.MEMBER).map(sanitizeUser);
      return sendJson(res, 200, { users: members });
    }

    if (method === 'GET' && path === '/api/admin/vips') {
      const user = await getAuthUser(req);
      assertPermission(user, 'can_request_vip');
      const vips = (await listUsers()).filter((u) => u.role === ROLES.VIP).map(sanitizeUser);
      return sendJson(res, 200, { users: vips });
    }

    const approveVipId = method === 'POST' ? userIdFrom(path, '/approve-vip') : null;
    if (approveVipId) {
      const user = await getAuthUser(req);
      assertManager(user);
      const updated = await approveVip(approveVipId, user.id);
      return sendJson(res, 200, { user: updated, message: 'VIP aprovado com sucesso' });
    }

    const revokeVipId = method === 'POST' ? userIdFrom(path, '/revoke-vip') : null;
    if (revokeVipId) {
      const user = await getAuthUser(req);
      assertManager(user);
      const updated = await revokeVip(revokeVipId, user);
      return sendJson(res, 200, { user: updated, message: 'VIP removido — utilizador voltou a membro normal' });
    }

    const requestVipId = method === 'POST' ? userIdFrom(path, '/request-vip') : null;
    if (requestVipId) {
      const user = await getAuthUser(req);
      assertPermission(user, 'can_request_vip');
      const updated = await requestVipPromotion(requestVipId, user.id);
      return sendJson(res, 200, {
        user: updated,
        message: 'Pedido enviado ao Proprietário ou Gerente para aprovação VIP',
      });
    }

    const rejectVipId = method === 'POST' ? userIdFrom(path, '/reject-vip-request') : null;
    if (rejectVipId) {
      const user = await getAuthUser(req);
      assertManager(user);
      const updated = await rejectVipRequest(rejectVipId);
      return sendJson(res, 200, { user: updated, message: 'Pedido VIP rejeitado' });
    }

    const requestRevokeId = method === 'POST' ? userIdFrom(path, '/request-vip-revocation') : null;
    if (requestRevokeId) {
      const user = await getAuthUser(req);
      assertPermission(user, 'can_request_vip');
      const updated = await requestVipRevocation(requestRevokeId, user.id, body?.reason);
      return sendJson(res, 200, {
        user: updated,
        message: 'Pedido de exoneração VIP enviado ao Proprietário ou Gerente',
      });
    }

    const approveRevokeId = method === 'POST' ? userIdFrom(path, '/approve-vip-revocation') : null;
    if (approveRevokeId) {
      const user = await getAuthUser(req);
      assertManager(user);
      const updated = await approveVipRevocation(approveRevokeId, user.id);
      return sendJson(res, 200, { user: updated, message: 'Exoneração VIP aprovada — utilizador voltou a membro' });
    }

    const rejectRevokeId = method === 'POST' ? userIdFrom(path, '/reject-vip-revocation') : null;
    if (rejectRevokeId) {
      const user = await getAuthUser(req);
      assertManager(user);
      const updated = await rejectVipRevocationRequest(rejectRevokeId);
      return sendJson(res, 200, { user: updated, message: 'Pedido de exoneração rejeitado' });
    }

    const demoteAdminId = method === 'POST' ? userIdFrom(path, '/demote-admin') : null;
    if (demoteAdminId) {
      const user = await getAuthUser(req);
      assertManager(user);
      const updated = await demoteAdmin(demoteAdminId, user);
      return sendJson(res, 200, { user: updated, message: 'Administrador removido — voltou a membro VIP' });
    }

    const demoteManagerId = method === 'POST' ? userIdFrom(path, '/demote-manager') : null;
    if (demoteManagerId) {
      const user = await getAuthUser(req);
      assertSuperAdmin(user);
      const updated = await demoteManager(demoteManagerId, user);
      return sendJson(res, 200, { user: updated, message: 'Gerente rebaixado — voltou a membro VIP' });
    }

    const promoteAdminId = method === 'POST' ? idFromPromote(path, 'promote-admin') : null;
    if (promoteAdminId) {
      const user = await getAuthUser(req);
      assertManager(user);
      const updated = await promoteToAdmin(
        promoteAdminId,
        { can_view_active_users: body.can_view_active_users ?? true, can_request_vip: body.can_request_vip ?? true },
        user,
      );
      return sendJson(res, 200, { user: updated, message: 'Promovido a Admin' });
    }

    const promoteManagerId = method === 'POST' ? idFromPromote(path, 'promote-manager') : null;
    if (promoteManagerId) {
      const user = await getAuthUser(req);
      assertSuperAdmin(user);
      const updated = await promoteToManager(promoteManagerId, user.id);
      return sendJson(res, 200, { user: updated, message: 'Promovido a Gerente — superior aos admins' });
    }

    const permissionsId = method === 'PATCH' ? path.match(/^\/api\/admin\/permissions\/([^/]+)$/)?.[1] : null;
    if (permissionsId) {
      const user = await getAuthUser(req);
      assertManager(user);
      const updated = await updateAdminPermissions(permissionsId, body, user);
      return sendJson(res, 200, { user: updated, message: 'Permissões atualizadas' });
    }

    return sendJson(res, 404, { error: 'Rota API não encontrada' });
  } catch (err) {
    handleError(res, err);
  }
}
