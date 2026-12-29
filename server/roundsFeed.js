/**
 * Rondas ao vivo da mesa. Só lê resultados: não há sinais nem previsões.
 * A ligação vem sempre das variáveis de ambiente. Sem elas, a app diz que não há
 * ligação: nunca mostra rondas inventadas.
 */
const GAME_ID = process.env.BACBO_GAME_ID || 'bac_bo';
const POLL_MS = Math.max(1500, Number(process.env.ROUNDS_POLL_MS) || 2000);
const LIMIT = 300;

const OUTCOME_WORDS = [
  ['Player', /player|jogador|azul|^p$/i],
  ['Banker', /banker|banca|vermelho|casa|^b$/i],
  ['Tie', /tie|empate|^t$/i],
];

export function normalizeOutcome(raw) {
  const text = String(raw ?? '');
  return OUTCOME_WORDS.find(([, words]) => words.test(text))?.[0] ?? null;
}

function feedConfig() {
  const url = (process.env.CASINO_SUPABASE_URL || process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.CASINO_SUPABASE_KEY || process.env.SUPABASE_KEY || '';
  return url && key ? { url, key } : null;
}

export class RoundsFeed {
  constructor({ onUpdate = () => {} } = {}) {
    this.onUpdate = onUpdate;
    this.rounds = [];
    this.status = feedConfig() ? 'offline' : 'unconfigured';
    this.updatedAt = null;
    this.timer = null;
    this.inFlight = null;
  }

  snapshot() {
    return { status: this.status, rounds: this.rounds, updatedAt: this.updatedAt };
  }

  refresh() {
    this.inFlight ??= this.load().finally(() => {
      this.inFlight = null;
    });
    return this.inFlight;
  }

  async load() {
    const config = feedConfig();
    if (!config) return this.snapshot();
    const before = `${this.status}|${this.rounds.at(-1)?.id}`;
    try {
      const params = new URLSearchParams({
        select: 'id,outcome,round_timestamp',
        game_id: `eq.${GAME_ID}`,
        order: 'round_timestamp.desc',
        limit: String(LIMIT),
      });
      const res = await fetch(`${config.url}/rest/v1/bac_bo_rounds?${params}`, {
        headers: { apikey: config.key, Authorization: `Bearer ${config.key}` },
        signal: AbortSignal.timeout(process.env.VERCEL ? 4500 : 10000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = await res.json();
      // Guardadas da mais antiga para a mais recente
      this.rounds = rows
        .map((r) => ({ id: String(r.id), outcome: normalizeOutcome(r.outcome), at: r.round_timestamp }))
        .filter((r) => r.outcome)
        .reverse();
      this.status = this.rounds.length ? 'live' : 'offline';
      this.updatedAt = new Date().toISOString();
    } catch (err) {
      console.warn('[mesa] Sem ligação às rondas:', err.message);
      this.status = 'offline';
    }
    if (before !== `${this.status}|${this.rounds.at(-1)?.id}`) this.onUpdate(this.snapshot());
    return this.snapshot();
  }

  start() {
    if (this.status === 'unconfigured') {
      console.log('[mesa] CASINO_SUPABASE_URL / CASINO_SUPABASE_KEY em falta: sem rondas ao vivo');
      return;
    }
    this.refresh();
    this.timer = setInterval(() => this.refresh(), POLL_MS);
  }

  stop() {
    clearInterval(this.timer);
  }
}
