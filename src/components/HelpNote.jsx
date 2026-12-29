import { HELP_LINE } from '../config/site';

export default function HelpNote() {
  return (
    <p className="mt-12 max-w-[70ch] border-t border-zinc-800 pt-5 text-sm leading-relaxed text-zinc-400">
      Só para maiores de 18 anos. O Sense Bot mostra estatística e simulações; não prevê resultados. Se o jogo te
      está a preocupar, liga para a{' '}
      <a href={`tel:${HELP_LINE}`} className="font-bold text-white underline">
        Linha {HELP_LINE}
      </a>{' '}
      (gratuita) ou pede a autoexclusão no site do SRIJ.
    </p>
  );
}
