/** Guias e tutoriais do Sense Bot */
export const SITE_GAMES_GUIDE = [
  {
    id: 'bac-bo',
    name: 'Bac Bo',
    image: '/games/bac-bo.png',
    topic: 'O que mostra a página Entradas?',
    active: true,
    category: 'Dados',
    content: [
      'O Bac Bo tem 3 resultados: Azul (Jogador), Vermelho (Casa) e Empate (Amarelo).',
      'As percentagens grandes são as hipóteses reais: 44,4% azul, 44,4% vermelho e 11,3% empate. São iguais em todas as rondas.',
      'ÚLTIMA RONDA mostra a cor que acabou de sair na mesa, não a próxima.',
      'O histórico mostra o que cada padrão do PDF teria jogado e o que saiu, com 1 € fictício.',
    ],
    tips: [
      'Compara sempre o acerto de um padrão com o “ao acaso”.',
      'Poucas entradas não provam nada: um saldo positivo pode ser só sorte.',
      'Nenhum padrão indica a cor seguinte, porque cada ronda são dados novos.',
    ],
  },
];

export const PLAYING_TUTORIALS = [
  {
    id: 'start',
    title: 'Como começar com o Sense Bot',
    icon: 'play',
    steps: [
      'Cria conta e espera pela aprovação VIP do Proprietário.',
      'Abre Entradas. A frase no topo diz se a mesa está ao vivo.',
      'Vê a última ronda, o catalogador e o histórico dos padrões.',
      'Escolhe um padrão no filtro para ver só as entradas dele.',
    ],
  },
  {
    id: 'gales',
    title: 'De onde vêm os “90% de acerto”',
    icon: 'layers',
    steps: [
      'Gale é dobrar a aposta depois de falhar.',
      'Com 3 gales, até apostar ao acaso acerta 90,4% das entradas.',
      'Cada falha completa custa 15 vezes a aposta base.',
      'Em média perdes cerca de 5% da aposta base por entrada.',
    ],
  },
  {
    id: 'bankroll',
    title: 'Se decidires jogar',
    icon: 'wallet',
    steps: [
      'Define antes quanto aceitas perder e quanto tempo vais jogar.',
      'Usa só dinheiro que não te faz falta.',
      'Não aumentes a aposta para recuperar perdas.',
      'Joga só em casinos com licença do SRIJ.',
    ],
  },
  {
    id: 'history',
    title: 'Ler o histórico correctamente',
    icon: 'history',
    steps: [
      'ACERTOU ou FALHOU é o resultado depois de a ronda acabar.',
      'O primeiro chip é a cor que o padrão jogou.',
      'SAIU é a cor real da mesa.',
      'Num empate, a aposta numa cor devolve 90%.',
    ],
  },
];
