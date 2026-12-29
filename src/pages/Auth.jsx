import { useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { randomSeed, simulateRounds } from '../../shared/bacbo/random.js';
import BigRoad from '../components/BigRoad';
import SenseBotLogo from '../components/SenseBotLogo';

export default function Auth() {
  const registering = useLocation().pathname === '/register';
  const { login, register, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', adult: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const rounds = useMemo(() => simulateRounds(150, randomSeed()), []);

  if (user) return <Navigate to="/Dashboard" replace />;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (registering) await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
      navigate('/Dashboard');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto grid min-h-screen max-w-5xl content-center gap-10 px-4 py-10 md:grid-cols-[1fr_22rem] md:items-center md:gap-14">
      <div className="min-w-0">
        <SenseBotLogo className="h-28 w-28" />
        <h1 className="page-title mt-5">Bac Bo com números a sério</h1>
        <p className="lead">Probabilidades reais, padrões postos à prova e simulador de banca. Tudo com dinheiro fictício.</p>
        <div className="sheet mt-6 hidden overflow-hidden md:block" aria-hidden="true">
          <BigRoad rounds={rounds} minColumns={20} label="Exemplo de registo" />
        </div>
      </div>

      <form onSubmit={submit} className="grid gap-4">
        <h2 className="section-title">{registering ? 'Criar conta' : 'Entrar'}</h2>
        {registering && (
          <label>
            <span className="field-label">Nome</span>
            <input className="field" autoComplete="name" required value={form.name} onChange={set('name')} />
          </label>
        )}
        <label>
          <span className="field-label">Email</span>
          <input className="field" type="email" autoComplete="email" required value={form.email} onChange={set('email')} />
        </label>
        <label>
          <span className="field-label">Password{registering && ' (mínimo 6 caracteres)'}</span>
          <input className="field" type="password" autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 6 : undefined} required value={form.password} onChange={set('password')} />
        </label>
        {registering && (
          <label className="flex items-start gap-3 text-sm leading-relaxed text-zinc-300">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" required checked={form.adult} onChange={set('adult')} />
            Tenho 18 anos ou mais e sei que o Sense Bot não prevê resultados.
          </label>
        )}
        {error && <p role="alert" className="m-0 text-sm font-semibold text-red-300">{error}</p>}
        <button type="submit" className="btn-primary" disabled={busy}>
          {registering ? (busy ? 'A criar conta' : 'Criar conta') : busy ? 'A entrar' : 'Entrar'}
        </button>
        <p className="m-0 text-sm text-zinc-400">
          {registering ? 'Já tens conta?' : 'Ainda não tens conta?'}{' '}
          <Link to={registering ? '/login' : '/register'} replace onClick={() => setError('')} className="font-bold text-white underline">
            {registering ? 'Entrar' : 'Criar conta'}
          </Link>
        </p>
      </form>
    </main>
  );
}
