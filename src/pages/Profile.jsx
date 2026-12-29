import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import BottomNav from '../components/BottomNav';
import SiteHeader from '../components/SiteHeader';
import { getRoleLabel } from '../utils/roles';

function formatDate(value, withTime = false) {
  if (!value) return '–';
  return new Date(value).toLocaleString('pt-PT', { dateStyle: withTime ? 'short' : 'long', ...(withTime && { timeStyle: 'short' }) });
}

export default function Profile() {
  const { user, logout, isVip, refreshUser } = useAuth();
  const [checking, setChecking] = useState(false);
  const pending = user?.vipRequest?.status === 'pending';

  const check = async () => {
    setChecking(true);
    try {
      await refreshUser();
    } finally {
      setChecking(false);
    }
  };

  return (
    <>
      <SiteHeader />
      <main className="page">
        <div className="max-w-lg">
          <h1 className="page-title break-words">{user?.name}</h1>
          <dl className="mt-6 divide-y divide-zinc-800 border-y border-zinc-800">
            {[
              ['Email', user?.email],
              ['Conta', getRoleLabel(user?.role)],
              ['Entraste em', formatDate(user?.createdAt)],
              ...(user?.vipApprovedAt ? [['VIP desde', formatDate(user.vipApprovedAt)]] : []),
              ['Último acesso', formatDate(user?.lastLoginAt, true)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-6 py-3.5">
                <dt className="text-zinc-400">{label}</dt>
                <dd className="m-0 min-w-0 break-words text-right font-semibold text-white">{value}</dd>
              </div>
            ))}
          </dl>
          {!isVip && (
            <div className="mt-6">
              <p className="leading-relaxed text-zinc-400">
                {pending ? 'O teu pedido VIP está em análise.' : 'A mesa ao vivo abre quando o Proprietário aprovar a tua conta como VIP.'}{' '}
                Até lá, vês rondas simuladas.
              </p>
              <button type="button" className="btn-primary mt-4" onClick={check} disabled={checking}>
                {checking ? 'A verificar' : 'Verificar aprovação'}
              </button>
            </div>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" className="btn-quiet" onClick={logout}>Terminar sessão</button>
          </div>
        </div>
      </main>
      <BottomNav />
    </>
  );
}
