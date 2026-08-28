import { permissionsForRole } from './permissions.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://btyescbddoopbbuacyhd.supabase.co';

function resolveServiceKey() {
  // SUPABASE_KEY é a chave do casino (anon) — nunca usar para contas
  return process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || '';
}

function isValidServiceKey(key) {
  if (!key) return false;
  if (key.startsWith('sb_publishable_')) return false;
  return true;
}

export function getSupabaseSetupHint(ping) {
  const reason = ping?.reason || 'unknown';
  if (reason === 'missing_key' || reason === 'invalid_key') {
    return 'Define SUPABASE_SERVICE_ROLE_KEY na Vercel (Settings → Environment). Usa a chave service_role do Supabase Dashboard → Settings → API — não uses a chave publishable/anon.';
  }
  if (reason === 'table_missing') {
    return 'Executa supabase/sense_bot_users.sql no Supabase SQL Editor (Dashboard → SQL → New query → Run).';
  }
  return `Supabase indisponível (${reason}). Verifica SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY na Vercel.`;
}

const SUPABASE_SERVICE_KEY = resolveServiceKey();

const TABLE = 'sense_bot_users';

function fetchTimeout(preferred = 10000) {
  return process.env.VERCEL ? Math.min(preferred, 9000) : preferred;
}

function headers(extra = {}) {
  return {
    apikey: SUPABASE_SERVICE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL && isValidServiceKey(SUPABASE_SERVICE_KEY));
}

async function pingOnce(timeoutMs) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}?select=id&limit=1`, {
    headers: headers(),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (res.status === 404 || res.status === 406) {
    const body = await res.text().catch(() => '');
    if (body.includes('PGRST205') || body.includes('Could not find')) {
      return { ok: false, reason: 'table_missing' };
    }
    return { ok: false, reason: 'table_missing' };
  }
  if (!res.ok) {
    const text = await res.text();
    return { ok: false, reason: 'error', detail: text.slice(0, 200) };
  }
  return { ok: true };
}

export async function pingUsersTable() {
  if (!SUPABASE_URL) return { ok: false, reason: 'missing_url' };
  if (!SUPABASE_SERVICE_KEY) return { ok: false, reason: 'missing_key' };
  if (!isValidServiceKey(SUPABASE_SERVICE_KEY)) {
    return { ok: false, reason: 'invalid_key', detail: 'Use service_role, not publishable/anon' };
  }

  const timeoutMs = fetchTimeout(5000);
  const attempts = process.env.VERCEL ? 2 : 1;

  for (let i = 0; i < attempts; i += 1) {
    try {
      const result = await pingOnce(timeoutMs);
      if (result.ok || result.reason !== 'network') return result;
    } catch (err) {
      if (i === attempts - 1) {
        return { ok: false, reason: 'network', detail: err.message };
      }
    }
  }

  return { ok: false, reason: 'network', detail: 'timeout' };
}

export async function getDatabaseStatus() {
  const ping = await pingUsersTable();
  let userCount = null;
  if (ping.ok) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}?select=id`, {
        headers: { ...headers(), Prefer: 'count=exact' },
        signal: AbortSignal.timeout(fetchTimeout(8000)),
      });
      const range = res.headers.get('content-range') || '';
      const m = range.match(/\/(\d+)$/);
      userCount = m ? Number(m[1]) : null;
    } catch {
      userCount = null;
    }
  }
  return {
    configured: isSupabaseConfigured(),
    ping,
    userCount,
    storage: ping.ok ? 'supabase' : process.env.VERCEL ? 'unavailable' : 'file',
    setupHint: ping.ok ? null : getSupabaseSetupHint(ping),
  };
}

function rowToUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    passwordHash: row.password_hash,
    role: row.role,
    permissions: permissionsForRole(row.role, row.permissions),
    vipApprovedAt: row.vip_approved_at,
    vipApprovedBy: row.vip_approved_by,
    vipRequest: row.vip_request,
    vipRevocationRequest: row.vip_revocation_request,
    lastLoginAt: row.last_login_at,
    lastSeenAt: row.last_seen_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function userToRow(user) {
  return {
    id: user.id,
    email: user.email?.toLowerCase(),
    name: user.name,
    password_hash: user.passwordHash,
    role: user.role,
    permissions: user.permissions || {},
    vip_approved_at: user.vipApprovedAt || null,
    vip_approved_by: user.vipApprovedBy || null,
    vip_request: user.vipRequest || null,
    vip_revocation_request: user.vipRevocationRequest || null,
    last_login_at: user.lastLoginAt || null,
    last_seen_at: user.lastSeenAt || null,
    created_at: user.createdAt,
    updated_at: user.updatedAt,
  };
}

export async function sbListUsers() {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/${TABLE}?select=*&order=created_at.desc`,
    { headers: headers(), signal: AbortSignal.timeout(fetchTimeout(15000)) },
  );
  if (!res.ok) throw new Error(`Supabase list users: ${res.status}`);
  const rows = await res.json();
  return rows.map(rowToUser);
}

export async function sbFindByEmail(email) {
  const q = encodeURIComponent(email.toLowerCase());
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/${TABLE}?email=eq.${q}&select=*&limit=1`,
    { headers: headers(), signal: AbortSignal.timeout(fetchTimeout(10000)) },
  );
  if (!res.ok) throw new Error(`Supabase find email: ${res.status}`);
  const rows = await res.json();
  return rowToUser(rows[0]) || null;
}

export async function sbFindById(id) {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/${TABLE}?id=eq.${id}&select=*&limit=1`,
    { headers: headers(), signal: AbortSignal.timeout(fetchTimeout(10000)) },
  );
  if (!res.ok) throw new Error(`Supabase find id: ${res.status}`);
  const rows = await res.json();
  return rowToUser(rows[0]) || null;
}

export async function sbInsertUser(user) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}`, {
    method: 'POST',
    headers: headers({ Prefer: 'return=representation' }),
    body: JSON.stringify(userToRow(user)),
    signal: AbortSignal.timeout(fetchTimeout(10000)),
  });

  if (res.status === 409) throw new Error('Email já registado');
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase insert user: ${res.status} ${text.slice(0, 120)}`);
  }

  const rows = await res.json();
  return rowToUser(Array.isArray(rows) ? rows[0] : rows);
}

export async function sbUpdateUser(id, patch) {
  const rowPatch = {};
  if (patch.email !== undefined) rowPatch.email = patch.email?.toLowerCase();
  if (patch.name !== undefined) rowPatch.name = patch.name;
  if (patch.passwordHash !== undefined) rowPatch.password_hash = patch.passwordHash;
  if (patch.role !== undefined) rowPatch.role = patch.role;
  if (patch.permissions !== undefined) rowPatch.permissions = patch.permissions;
  if (patch.vipApprovedAt !== undefined) rowPatch.vip_approved_at = patch.vipApprovedAt;
  if (patch.vipApprovedBy !== undefined) rowPatch.vip_approved_by = patch.vipApprovedBy;
  if (patch.vipRequest !== undefined) rowPatch.vip_request = patch.vipRequest;
  if (patch.vipRevocationRequest !== undefined) rowPatch.vip_revocation_request = patch.vipRevocationRequest;
  if (patch.lastLoginAt !== undefined) rowPatch.last_login_at = patch.lastLoginAt;
  if (patch.lastSeenAt !== undefined) rowPatch.last_seen_at = patch.lastSeenAt;
  rowPatch.updated_at = new Date().toISOString();

  const res = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}?id=eq.${id}`, {
    method: 'PATCH',
    headers: headers({ Prefer: 'return=representation' }),
    body: JSON.stringify(rowPatch),
    signal: AbortSignal.timeout(fetchTimeout(10000)),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase update user: ${res.status} ${text.slice(0, 120)}`);
  }

  const rows = await res.json();
  const user = rowToUser(Array.isArray(rows) ? rows[0] : rows);
  if (!user) throw new Error('Utilizador não encontrado');
  return user;
}

export async function sbUpsertUsers(users) {
  if (!users.length) return 0;

  const res = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}?on_conflict=id`, {
    method: 'POST',
    headers: headers({
      Prefer: 'resolution=merge-duplicates,return=minimal',
    }),
    body: JSON.stringify(users.map(userToRow)),
    signal: AbortSignal.timeout(fetchTimeout(30000)),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase upsert users: ${res.status} ${text.slice(0, 200)}`);
  }

  return users.length;
}
