import { WHATSAPP_GROUP_URL } from '../config/site';
import BottomNav from '../components/BottomNav';
import HelpNote from '../components/HelpNote';
import SiteHeader from '../components/SiteHeader';

const FAQ = [
  ['O Sense Bot diz-me onde apostar?', 'Não. No Bac Bo cada ronda são dados novos, por isso nenhum histórico indica a cor seguinte. A app mostra as probabilidades reais e deixa-te testar estratégias sem dinheiro.'],
  ['Porque é que os padrões parecem funcionar?', 'Porque séries, escadas e pares aparecem sempre em resultados ao acaso, e lembramo-nos mais das vezes em que bateram certo. Na página Padrões vês quantas vezes acertam ao longo de muitas rondas.'],
  ['O que é um gale?', 'É dobrar a aposta depois de falhar. Com 3 gales, uma falha completa custa 15 vezes a aposta base.'],
  ['O que muda com o VIP?', 'Passas a ver as rondas reais da mesa, quando a ligação está configurada, e podes testar os padrões nelas. As simulações estão abertas a todos os membros.'],
  ['O que é a “margem de erro”?', 'A zona onde o acerto verdadeiro deve estar. Com poucas rondas é larga, e um resultado bom pode ser só sorte.'],
];

export default function Support() {
  return (
    <>
      <SiteHeader />
      <main className="page">
        <h1 className="page-title">Ajuda</h1>
        <div className="mt-6 max-w-[70ch] divide-y divide-zinc-800 border-y border-zinc-800">
          {FAQ.map(([question, answer]) => (
            <details key={question} className="group py-4">
              <summary className="cursor-pointer text-lg font-bold text-white">{question}</summary>
              <p className="mb-0 mt-2 leading-relaxed text-zinc-400">{answer}</p>
            </details>
          ))}
        </div>
        <a href={WHATSAPP_GROUP_URL} target="_blank" rel="noopener noreferrer" className="btn-quiet mt-6 no-underline">
          Falar no grupo WhatsApp
        </a>
        <HelpNote />
      </main>
      <BottomNav />
    </>
  );
}
