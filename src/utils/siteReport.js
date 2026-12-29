const DAY = 86_400_000;

/** Linhas da tabela de gestão. A percentagem é sempre sobre todas as contas. */
export function siteReport(users, tableConnections = 0, now = Date.now()) {
  const total = users.length;
  const within = (value, days) => value && now - Date.parse(value) <= days * DAY;
  const count = (test) => users.filter(test).length;
  const rows = [
    ['online', 'Actividade', 'Online agora', count((u) => u.activity?.online)],
    ['table', 'Actividade', 'Na mesa ao vivo agora', tableConnections],
    ['active7', 'Actividade', 'Activas nos últimos 7 dias', count((u) => within(u.lastSeenAt, 7))],
    ['active30', 'Actividade', 'Activas nos últimos 30 dias', count((u) => within(u.lastSeenAt, 30))],
    ['never', 'Actividade', 'Sem qualquer acesso', count((u) => !u.lastSeenAt && !u.lastLoginAt)],
    ['new7', 'Crescimento', 'Criadas nos últimos 7 dias', count((u) => within(u.createdAt, 7))],
    ['new30', 'Crescimento', 'Criadas nos últimos 30 dias', count((u) => within(u.createdAt, 30))],
    ['member', 'Tipo de conta', 'Membros', count((u) => u.role === 'member')],
    ['vip', 'Tipo de conta', 'VIP', count((u) => u.role === 'vip')],
    ['staff', 'Tipo de conta', 'Admins e gerentes', count((u) => ['admin', 'manager'].includes(u.role))],
    ['requests', 'Pedidos por tratar', 'Aprovação VIP', count((u) => u.vipRequest?.status === 'pending')],
    ['revocations', 'Pedidos por tratar', 'Exoneração VIP', count((u) => u.vipRevocationRequest?.status === 'pending')],
  ];
  return rows.map(([id, group, label, value]) => ({ id, group, label, value, share: total ? value / total : null }));
}
