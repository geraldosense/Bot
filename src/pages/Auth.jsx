import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SenseBotLogo from '../components/SenseBotLogo';

export default function Auth() {
  const registering = useLocation().pathname === '/register';
  const { login, register, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', adult: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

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
    <main className="mx-auto flex min-h-screen max-w-sm flex-col px-4 pb-10 pt-10 sm:pt-14">
      <SenseBotLogo className="mx-auto h-48 w-48 sm:h-56 sm:w-56" />
      <h1 className="m-0 mt-4 text-center text-2xl font-extrabold tracking-tight text-white">Bac Bo ao vivo, ronda a ronda</h1>
      <p className="mb-8 mt-2 text-center leading-relaxed text-zinc-400">Resultados da mesa, percentagens e histórico.</p>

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
