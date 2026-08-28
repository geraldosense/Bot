import { MANAGER_PERMISSIONS, ROLES } from './roleHierarchy.js';

export const DEFAULT_PERMISSIONS = {
  can_request_vip: false,
  can_view_active_users: false,
  can_manage_admins: false,
};

export function normalizePermissions(raw) {
  let value = raw;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      value = {};
    }
  }
  if (!value || typeof value !== 'object') {
    return { ...DEFAULT_PERMISSIONS };
  }
  return {
    can_request_vip: !!value.can_request_vip,
    can_view_active_users: !!value.can_view_active_users,
    can_manage_admins: !!value.can_manage_admins,
  };
}

/** Garante permissões coerentes com o cargo — evita admins/gerentes bloqueados por JSON vazio */
export function permissionsForRole(role, stored = {}) {
  const normalized = normalizePermissions(stored);
  if (role === ROLES.SUPER_ADMIN) {
    return {
      can_request_vip: true,
      can_view_active_users: true,
      can_manage_admins: true,
    };
  }
  if (role === ROLES.MANAGER) {
    return { ...MANAGER_PERMISSIONS };
  }
  return normalized;
}
