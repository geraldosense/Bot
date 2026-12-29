import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Clock } from 'lucide-react';

export function VipStatusBanner({ user, compact = false }) {
  const pending = user?.vipRequest?.status === 'pending';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl border ${
        pending
          ? 'bg-amber-500/10 border-amber-500/30'
          : 'bg-zinc-900/60 border-zinc-700/50'
      } ${compact ? 'p-3' : 'p-4'}`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            pending ? 'bg-amber-500/20' : 'bg-zinc-800'
          }`}
        >
          {pending ? (
            <Clock className="w-5 h-5 text-amber-400" />
          ) : (
            <Lock className="w-5 h-5 text-zinc-400" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-white font-bold text-sm">
            {pending ? 'Verificação VIP em análise' : 'Conta ainda não é VIP'}
          </p>
          <p className="text-zinc-400 text-xs mt-1 leading-relaxed">
            {pending
              ? 'O Proprietário irá confirmar o teu acesso em breve.'
              : 'A mesa ao vivo fica disponível após aprovação VIP.'}
          </p>
          {!compact && (
            <Link
              to="/Support"
              className="inline-block mt-2 text-emerald-400 text-xs font-bold hover:underline"
            >
              Centro de ajuda →
            </Link>
          )}
        </div>
      </div>
    </motion.div>
  );
}
