import { ODDS, galeTable } from '../../shared/bacbo/odds.js';
import { WHATSAPP_GROUP_URL } from '../config/site';
import BottomNav from '../components/BottomNav';
import HelpNote from '../components/HelpNote';
import SiteHeader from '../components/SiteHeader';
import { formatPercent } from '../utils/format';

const STEPS = [
  ['Lê as rondas da mesa', 'Com conta VIP e a ligação configurada, são rondas reais. Caso contrário, são simuladas e a página diz “Demonstração”.'],
  ['Procura os 16 padrões do manual', 'Xadrez, rampa, barreira, parzinho e os restantes. Quando um aparece, a app regista a cor que ele mandava jogar.'],
  ['Espera pelo resultado', 'A entrada só vai para o histórico depois de a ronda acabar, com o que saiu e o saldo de 1 € fictício.'],
  ['Compara com o acaso', 'Se um padrão funcionasse, o acerto ficava sempre acima do “acerto ao acaso”, e não só numa amostra pequena.'],
];

const FAQ = [
  ['Porque é que não me diz onde apostar?', `Porque ninguém o pode saber. Cada ronda são dados novos: azul ${formatPercent(ODDS.Player)}, vermelho ${formatPercent(ODDS.Banker)} e amarelo (empate) ${formatPercent(ODDS.Tie)}, seja qual for o histórico.`],
  ['Vejo saldo positivo. O padrão funciona?', 'Em poucas entradas é normal haver saldos positivos e negativos, só por sorte. Muda de mesa ou espera por mais rondas e vê se se mantém.'],
  ['O que muda com o VIP?', 'Passas a ver as rondas reais da mesa, quando a ligação está configurada.'],
];

export default function Support() {
  return (
    <>
      <SiteHeader />
      <main className="page">
        <h1 className="page-title">Como funciona</h1>
        <ol className="mt-6 grid list-none gap-x-10 gap-y-6 p-0 sm:grid-cols-2">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="border-t border-zinc-700 pt-4">
              <h2 className="m-0 text-lg font-bold text-white">{i + 1}. {title}</h2>
              <p className="mb-0 mt-1.5 max-w-[52ch] leading-relaxed text-zinc-400">{text}</p>
            </li>
          ))}
        </ol>

        <section className="mt-12">
          <h2 className="section-title">Porque é que os robôs mostram “90% de acerto”</h2>
          <p className="mt-2 max-w-[65ch] leading-relaxed text-zinc-400">
            Por causa dos gales, que dobram a aposta depois de cada falha. Acerta-se mais vezes, mas cada falha completa
            custa muito mais. Estes números são para apostas ao acaso.
          </p>
          <div className="sheet mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-right text-sm">
              <thead>
                <tr className="border-b border-card-line text-ink-soft">
                  <th scope="col" className="px-4 py-3 text-left font-semibold sm:px-6">Gales</th>
                  <th scope="col" className="px-2 py-3 font-semibold">Acerto</th>
                  <th scope="col" className="px-2 py-3 font-semibold">Falha custa</th>
                  <th scope="col" className="px-4 py-3 font-semibold sm:px-6">Resultado médio</th>
                </tr>
              </thead>
              <tbody>
                {galeTable(3).map((g) => (
                  <tr key={g.gales} className="border-b border-card-line text-base last:border-b-0">
                    <th scope="row" className="px-4 py-3 text-left font-bold sm:px-6">{g.gales === 0 ? 'Nenhum' : g.gales}</th>
                    <td className="px-2">{formatPercent(g.hitRate)}</td>
                    <td className="px-2">{g.cost}x</td>
                    <td className="px-4 font-bold sm:px-6">{formatPercent(g.expected)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-zinc-400">O resultado médio é por entrada, em percentagem da aposta base. O custo da falha é em número de apostas base.</p>
        </section>

        <section className="mt-12 max-w-[70ch]">
          <h2 className="section-title">Perguntas</h2>
          <div className="mt-3 divide-y divide-zinc-800 border-y border-zinc-800">
            {FAQ.map(([question, answer]) => (
              <details key={question} className="py-4">
                <summary className="cursor-pointer text-lg font-bold text-white">{question}</summary>
                <p className="mb-0 mt-2 leading-relaxed text-zinc-400">{answer}</p>
              </details>
            ))}
          </div>
          <a href={WHATSAPP_GROUP_URL} target="_blank" rel="noopener noreferrer" className="btn-quiet mt-6 no-underline">
            Falar no grupo WhatsApp
          </a>
        </section>
        <HelpNote />
      </main>
      <BottomNav />
    </>
  );
}
