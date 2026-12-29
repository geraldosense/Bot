import { useEffect, useState } from 'react';
import { HELP_LINE } from '../config/site';
import { useStoredState } from '../hooks/useStoredState';
import { formatMoney } from '../utils/format';

const EMPTY = { lossLimit: 20, minutes: 30, startedAt: null, balance: 0, endedBy: null };
const clock = (ms) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

/** Limites definidos antes de jogar. Durante a sessão não se podem aumentar. */
export default function SessionLimits() {
  const [session, setSession] = useStoredState('sense_session', EMPTY);
  const [now, setNow] = useState(Date.now);
  const [amount, setAmount] = useState('');
  const running = session.startedAt && !session.endedBy;
  const left = running ? session.startedAt + session.minutes * 60_000 - now : 0;

  useEffect(() => {
    if (!running) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (running && left <= 0) setSession((s) => ({ ...s, endedBy: 'time' }));
  }, [running, left, setSession]);

  const log = (sign) => {
    const value = Number(amount.replace(',', '.'));
    if (!(value > 0)) return;
    setAmount('');
    setSession((s) => {
      const balance = s.balance + sign * value;
      return { ...s, balance, endedBy: balance <= -s.lossLimit ? 'loss' : null };
    });
  };

  if (session.endedBy) {
    const text = {
      loss: `Chegaste ao limite de perda de ${formatMoney(session.lossLimit)}. Pára por hoje.`,
      time: `Passaram os ${session.minutes} minutos que definiste. Pára por hoje.`,
      user: 'Sessão terminada.',
    }[session.endedBy];
    return (
      <div className="rounded-md border border-zinc-700 p-5" role="status">
        <p className="m-0 text-lg font-bold text-white">{text}</p>
        <p className="my-4 leading-relaxed text-zinc-400">
          Saldo registado: {formatMoney(session.balance, { sign: true })}. Aumentar apostas para recuperar é o que mais
          depressa esvazia a banca. Se for difícil parar, a Linha {HELP_LINE} é gratuita.
        </p>
        <button type="button" className="btn-quiet" onClick={() => setSession((s) => ({ ...EMPTY, lossLimit: s.lossLimit, minutes: s.minutes }))}>
          Fechar sessão
        </button>
      </div>
    );
  }

  if (!running) {
    return (
      <form
        className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setSession((s) => ({ ...s, startedAt: Date.now(), balance: 0 }));
        }}
      >
        <label>
          <span className="field-label">Limite de perda (€)</span>
          <input className="field" type="number" min="1" step="1" required value={session.lossLimit} onChange={(e) => setSession((s) => ({ ...s, lossLimit: e.target.value === '' ? '' : Number(e.target.value) }))} />
        </label>
        <label>
          <span className="field-label">Tempo máximo (minutos)</span>
          <input className="field" type="number" min="5" max="240" step="5" required value={session.minutes} onChange={(e) => setSession((s) => ({ ...s, minutes: e.target.value === '' ? '' : Number(e.target.value) }))} />
        </label>
        <button type="submit" className="btn-primary">Começar sessão</button>
      </form>
    );
  }

  return (
    <div className="rounded-md border border-zinc-700 p-5">
      <dl className="m-0 flex flex-wrap gap-x-10 gap-y-3">
        {[
          ['Tempo que resta', clock(left)],
          ['Saldo', formatMoney(session.balance, { sign: true })],
          ['Até ao limite', formatMoney(session.lossLimit + session.balance)],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-zinc-400">{label}</dt>
            <dd className="m-0 text-2xl font-extrabold text-white">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 flex flex-wrap items-end gap-3">
        <label className="w-36">
          <span className="field-label">Valor (€)</span>
          <input className="field" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <button type="button" className="btn-quiet" onClick={() => log(-1)}>Registar perda</button>
        <button type="button" className="btn-quiet" onClick={() => log(1)}>Registar ganho</button>
        <button type="button" className="btn-primary" onClick={() => setSession((s) => ({ ...s, endedBy: 'user' }))}>Terminar sessão</button>
      </div>
    </div>
  );
}
