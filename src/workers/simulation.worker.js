import { backtestSimulated } from '../../shared/bacbo/backtest.js';
import { simulateBankroll } from '../../shared/bacbo/bankroll.js';

self.onmessage = ({ data: { id, type, payload } }) => {
  try {
    const result =
      type === 'backtest'
        ? backtestSimulated(payload.count, payload.seed, (progress) => self.postMessage({ id, progress }))
        : simulateBankroll(payload);
    self.postMessage({ id, result });
  } catch (err) {
    self.postMessage({ id, error: err.message });
  }
};
