/**
 * Padrões do manual, escritos como regras testáveis.
 *
 * `runs` são as séries de cor já formadas, da mais antiga para a actual
 * (ex.: azul, vermelho, vermelho => [1, 2]). Os empates não quebram séries.
 * `bet` devolve 'same' (cor actual), 'opposite' (outra cor), 'tie' ou null.
 */
const endsWith = (runs, shape) => {
  // tem de existir uma série anterior, para a primeira da forma estar completa
  if (runs.length <= shape.length) return false;
  const offset = runs.length - shape.length;
  return shape.every((n, i) => runs[offset + i] === n);
};
const last = (runs) => runs[runs.length - 1] || 0;
const beforeLast = (runs) => runs[runs.length - 2] || 0;

export const PATTERNS = [
  { id: 'xadrez', name: 'Xadrez', page: 1, rule: 'Cinco cores alternadas: apostar que repete a última.', example: [1, 1, 1, 1, 1], bet: (r) => (endsWith(r, [1, 1, 1, 1, 1]) ? 'same' : null) },
  { id: 'rampa', name: 'Rampa', page: 2, rule: 'Séries de 3, 2 e 1: apostar na cor oposta.', example: [3, 2, 1], bet: (r) => (endsWith(r, [3, 2, 1]) ? 'opposite' : null) },
  { id: 'rampa-alongada', name: 'Rampa alongada', page: 3, rule: 'Séries de 5, 3 e 2: apostar na cor oposta.', example: [5, 3, 2], bet: (r) => (endsWith(r, [5, 3, 2]) ? 'opposite' : null) },
  { id: 'rampa-invertida', name: 'Rampa invertida', page: 4, rule: 'Séries de 1, 2 e 3: apostar na cor oposta.', example: [1, 2, 3], bet: (r) => (endsWith(r, [1, 2, 3]) ? 'opposite' : null) },
  { id: 'barreira', name: 'Barreira', page: 5, rule: 'Quatro ou mais da mesma cor: apostar na cor oposta.', example: [1, 4], bet: (r) => (last(r) >= 4 ? 'opposite' : null) },
  { id: 'tres-por-dois', name: '3x2', page: 6, rule: 'Dois pares e mais uma: apostar que forma o terceiro par.', example: [2, 2, 1], bet: (r) => (endsWith(r, [2, 2, 1]) ? 'same' : null) },
  { id: 'parzinho', name: 'Parzinho', page: 7, rule: 'Dois pares seguidos: apostar na cor oposta.', example: [2, 2], bet: (r) => (endsWith(r, [2, 2]) ? 'opposite' : null) },
  { id: 'perninhas', name: 'Perninhas', page: 8, rule: 'Séries de 2, 1, 2 e 1: apostar na cor oposta.', example: [2, 1, 2, 1], bet: (r) => (endsWith(r, [2, 1, 2, 1]) ? 'opposite' : null) },
  { id: 'torres', name: 'Torres gémeas', page: 9, rule: 'Duas séries iguais de 3 ou mais: apostar na cor oposta.', example: [4, 4], bet: (r) => (r.length > 2 && last(r) >= 3 && last(r) === beforeLast(r) ? 'opposite' : null) },
  { id: 'v', name: 'V', page: 10, rule: 'Séries de 2, 3 e 2: apostar na cor oposta.', example: [2, 3, 2], bet: (r) => (endsWith(r, [2, 3, 2]) ? 'opposite' : null) },
  { id: 'quebra-surf', name: 'Quebra de surf', page: 11, rule: 'Série de 5 ou mais que quebra: apostar que volta à cor da série.', example: [5, 1], bet: (r) => (last(r) === 1 && beforeLast(r) >= 5 ? 'opposite' : null) },
  { id: 'surf-grande', name: 'Surf grande', page: 12, rule: 'Oito ou mais da mesma cor: apostar que quebra.', example: [8], bet: (r) => (last(r) >= 8 ? 'opposite' : null) },
  { id: 'trinca', name: 'Trinca 3x3', page: 25, rule: 'Duas trincas e a terceira a formar: apostar que completa.', example: [3, 3, 1], bet: (r) => (endsWith(r, [3, 3, 1]) || endsWith(r, [3, 3, 2]) ? 'same' : null) },
  { id: 'quebra-sequencia', name: 'Quebra de sequência', page: 28, rule: 'Seis ou mais da mesma cor: apostar na cor oposta.', example: [6], bet: (r) => (last(r) >= 6 ? 'opposite' : null) },
  { id: 'tres-iguais', name: 'Três iguais', page: 52, rule: 'Três da mesma cor: apostar que sai a quarta.', example: [1, 3], bet: (r) => (last(r) === 3 ? 'same' : null) },
  { id: 'empate-vizinho', name: 'Empate perto de empate', page: 13, rule: 'Houve empate numa das 2 últimas rondas: apostar no empate.', example: null, bet: (_r, sinceTie) => (sinceTie <= 2 ? 'tie' : null) },
];
