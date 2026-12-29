const group = (text) => text.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');

export function formatNumber(value, decimals = 0) {
  const n = Number(value) || 0;
  const [int, dec] = Math.abs(n).toFixed(decimals).split('.');
  const zero = Number(Math.abs(n).toFixed(decimals)) === 0;
  return `${n < 0 && !zero ? '−' : ''}${group(int)}${dec ? `,${dec}` : ''}`;
}

export const formatPercent = (value, decimals = 1) => `${formatNumber(value * 100, decimals)}%`;

/** Com `sign`, mostra sempre + ou − */
export function formatMoney(value, { sign = false, decimals = 2 } = {}) {
  const text = formatNumber(value, decimals);
  return `${sign && Number(value) > 0 ? '+' : ''}${text} €`;
}
