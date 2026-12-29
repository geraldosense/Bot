import { Link, useLocation } from 'react-router-dom';
import { FlaskConical, Grid3x3, Shield, User, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const TABS = [
  { path: '/Dashboard', icon: Grid3x3, label: 'Mesa' },
  { path: '/Lab', icon: FlaskConical, label: 'Padrões' },
  { path: '/Banca', icon: Wallet, label: 'Banca' },
  { path: '/Profile', icon: User, label: 'Perfil' },
];

export default function BottomNav() {
  const { pathname } = useLocation();
  const { user, isAdmin } = useAuth();
  if (!user) return null;
  const tabs = isAdmin ? [...TABS, { path: '/Admin', icon: Shield, label: 'Gestão' }] : TABS;

  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-50 border-t border-zinc-700 bg-zinc-900 pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-lg list-none p-0 m-0">
        {tabs.map(({ path, icon: Icon, label }) => {
          const active = pathname === path;
          return (
            <li key={path} className="flex-1">
              <Link
                to={path}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 border-t-2 text-xs font-semibold no-underline ${
                  active ? 'border-white text-white' : 'border-transparent text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
