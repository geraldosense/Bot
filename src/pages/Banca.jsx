import { useEffect } from 'react';
import { galeCost, galeTable } from '../../shared/bacbo/odds.js';
import { randomSeed } from '../../shared/bacbo/random.js';
import BankrollChart from '../components/BankrollChart';
import BottomNav from '../components/BottomNav';
import HelpNote from '../components/HelpNote';
import SessionLimits from '../components/SessionLimits';
import SiteHeader from '../components/SiteHeader';
import { useSimulation } from '../hooks/useSimulation';
import { useStoredState } from '../hooks/useStoredState';
import { formatMoney, formatNumber, formatPercent } from '../utils/format';

const DEFAULTS = { bankroll: 200, baseBet: 5, gales: 3, entries: 100, lossLimit: 0 };
const FIELDS = [
  { key: 'bankroll', label: 'Banca (€)', min: 1, max: 1_000_000, step: 'any' },
  { key: 'baseBet', label: 'Aposta base (€)', min: 0.1, max: 100_000, step: 'any' },
  { key: 'entries', label: 'Entradas por sessão', min: 1, max: 1000, step: 1 },
  { key: 'lossLimit', label: 'Parar ao perder (€, 0 = sem limite)', min: 0, max: 1_000_000, step: 'any' },
];
const GALES = galeTable(3);

export default function Banca() {
  const { running, result, error, run } = useSimulation('bankroll');
  const [form, setForm] = useStoredState('sense_bankroll', DEFAULTS);

  const simulate = () => {
    const lossLimit = Math.min(Number(form.lossLimit) || 0, Number(form.bankroll));
    run({ ...Object.fromEntries(Object.entries(form).map(([k, v]) => [k, Number(v)])), lossLimit, seed: randomSeed() });
  };

  // Primeira simulação ao abrir a página
  useEffect(() => {
    simulate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  return (
    <>
      <SiteHeader />
      <main className="page">
        <h1 className="page-title">O que os gales fazem à tua banca</h1>
        <p className="lead">
          Dobrar a aposta depois de falhar faz acertar mais vezes, mas cada falha completa leva muito mais dinheiro. Aqui
          vês as duas coisas juntas, sem gastar nada.
        </p>

        <form
          className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            simulate();
          }}
        >
          {FIELDS.map(({ key, label, ...rest }) => (
            <label key={key}>
              <span className="field-label">{label}</span>
              <input className="field" type="number" required {...rest} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} />
            </label>
          ))}
          <label>
            <span className="field-label">Gales depois de falhar</span>
            <select className="field" value={form.gales} onChange={(e) => setForm((f) => ({ ...f, gales: Number(e.target.value) }))}>
              {[0, 1, 2, 3].map((g) => (
                <option key={g} value={g}>{g === 0 ? 'Sem gales' : g}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn-primary self-end" disabled={running}>
            {running ? 'A simular' : 'Simular sessões'}
          </button>
        </form>
        <p className="mt-3 text-sm text-zinc-400">
          Uma falha completa custa {formatMoney(galeCost(Number(form.gales)) * (Number(form.baseBet) || 0))}.
        </p>
        {error && <p role="alert" className="text-red-300">{error}</p>}

        {result && (
          <section className="mt-8" aria-live="polite">
            <h2 className="section-title max-w-[60ch]">
              {formatPercent(result.losingShare, 0)} das sessões acabaram a perder, apesar de {formatPercent(result.entryHitRate, 0)} das entradas acertarem.
            </h2>
            <div className="sheet mt-4 p-4 sm:p-6">
              <BankrollChart path={result.path} bankroll={result.bankroll} />
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft">
                <span className="flex items-center gap-2"><span className="h-0.5 w-5 bg-player" aria-hidden="true" /> Sessão do meio</span>
                <span className="flex items-center gap-2"><span className="h-3 w-5 bg-player/20" aria-hidden="true" /> 8 em cada 10 sessões</span>
                <span className="flex items-center gap-2"><span className="h-0.5 w-5 bg-ink" aria-hidden="true" /> Banca inicial</span>
              </div>
              <dl className="mb-0 mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-card-line pt-5 lg:grid-cols-4">
                {[
                  ['Resultado médio', formatMoney(result.mean - result.bankroll, { sign: true })],
                  ['Sessão do meio', formatMoney(result.median - result.bankroll, { sign: true })],
                  ['1 em cada 10 acaba abaixo de', formatMoney(result.p10)],
                  result.stoppedShare > 0
                    ? ['Pararam no limite', formatPercent(result.stoppedShare, 0)]
                    : ['Ficaram sem banca para continuar', formatPercent(result.brokeShare, 0)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-sm text-ink-soft">{label}</dt>
                    <dd className="m-0 mt-0.5 text-xl font-extrabold">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <p className="mt-3 text-sm text-zinc-400">
              {formatNumber(result.sessions)} sessões simuladas, com cor ao acaso. A simulação pára quando já não há dinheiro para o gale
              seguinte. O empate devolve 90% e conta como falha.
            </p>
          </section>
        )}

        <section className="mt-12">
          <h2 className="section-title">De onde vêm os “90% de acerto”</h2>
          <p className="mt-2 max-w-[65ch] leading-relaxed text-zinc-400">
            Dos gales, não de uma previsão. Esta tabela é para apostas ao acaso.
          </p>
          <div className="sheet mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-right text-sm">
              <thead>
                <tr className="border-b border-card-line text-ink-soft">
                  <th scope="col" className="px-4 py-3 text-left font-semibold sm:px-6">Gales</th>
                  <th scope="col" className="px-2 py-3 font-semibold">Entradas certas</th>
                  <th scope="col" className="px-2 py-3 font-semibold">Falha completa custa</th>
                  <th scope="col" className="px-4 py-3 font-semibold sm:px-6">Resultado médio</th>
                </tr>
              </thead>
              <tbody>
                {GALES.map((g) => (
                  <tr key={g.gales} className="border-b border-card-line text-base last:border-b-0">
                    <th scope="row" className="px-4 py-3 text-left font-bold sm:px-6">{g.gales === 0 ? 'Sem gales' : g.gales}</th>
                    <td className="px-2">{formatPercent(g.hitRate)}</td>
                    <td className="px-2">{g.cost}x a base</td>
                    <td className="px-4 font-bold sm:px-6">{formatPercent(g.expected)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-zinc-400">O resultado médio é por entrada, em percentagem da aposta base.</p>
        </section>

        <section className="mt-12">
          <h2 className="section-title">Limites antes de jogar</h2>
          <p className="mb-5 mt-2 max-w-[65ch] leading-relaxed text-zinc-400">
            Se decidires jogar, marca aqui o máximo que aceitas perder e o tempo. A app avisa-te quando chegares lá; não está
            ligada ao casino, por isso és tu que registas os valores.
          </p>
          <SessionLimits />
        </section>
        <HelpNote />
      </main>
      <BottomNav />
    </>
  );
}
