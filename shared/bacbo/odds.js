/**
 * Matemática exacta do Bac Bo.
 * Cada lado lança 2 dados; ganha a soma maior. Nada aqui é estimado:
 * as 1296 combinações possíveis são contadas uma a uma.
 */
export const OUTCOMES = ['Player', 'Banker', 'Tie'];

export const OUTCOME_INFO = {
  Player: { label: 'Azul', side: 'Jogador' },
  Banker: { label: 'Vermelho', side: 'Banca' },
  Tie: { label: 'Amarelo', side: 'Empate' },
};

/** Num empate, a aposta numa cor devolve 90%. */
export const TIE_REFUND = 0.9;

export const TIE_PAYOUTS = { 2: 88, 3: 25, 4: 10, 5: 6, 6: 4, 7: 4, 8: 4, 9: 6, 10: 10, 11: 25, 12: 88 };

const waysToRoll = (sum) => 6 - Math.abs(7 - sum);

function computeOdds() {
  const total = 36 * 36;
  let tieWays = 0;
  let tieReturn = 0;
  for (let sum = 2; sum <= 12; sum++) {
    const ways = waysToRoll(sum) ** 2;
    tieWays += ways;
    tieReturn += ways * (TIE_PAYOUTS[sum] + 1);
  }
  const tie = tieWays / total;
  const color = (1 - tie) / 2;
  return {
    Player: color,
    Banker: color,
    Tie: tie,
    /** Resultado médio por 1 € apostado */
    colorEdge: color * 2 + tie * TIE_REFUND - 1,
    tieEdge: tieReturn / total - 1,
  };
}

export const ODDS = Object.freeze(computeOdds());

/** Custo total, em apostas base, de falhar a entrada e todos os gales. */
export function galeCost(gales) {
  return 2 ** (gales + 1) - 1;
}

/** O que os gales fazem à taxa de acerto e ao custo, apostando ao acaso. */
export function galeTable(maxGales = 3) {
  const miss = 1 - ODDS.Player;
  return Array.from({ length: maxGales + 1 }, (_, gales) => {
    let reach = 1;
    let expected = 0;
    for (let i = 0; i <= gales; i++) {
      expected += reach * 2 ** i * ODDS.colorEdge;
      reach *= miss;
    }
    return { gales, hitRate: 1 - reach, cost: galeCost(gales), expected };
  });
}
