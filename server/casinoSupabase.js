/**
 * Supabase da mesa Evolution Bac Bo (rounds + sinais IA).
 * Separado do Supabase de contas (sense_bot_users).
 *
 * Contas → SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
 * Casino → CASINO_SUPABASE_URL + CASINO_SUPABASE_KEY (ou SUPABASE_KEY legacy)
 */

export const DEFAULT_CASINO_URL = 'https://btyescbddoopbbuacyhd.supabase.co';
export const DEFAULT_CASINO_KEY =
  'sb_publishable_eqZiBte_sQPi_YQQpGpl0w_7aMhJjgr';

function casinoCandidates() {
  const envUrl = process.env.CASINO_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const envKey =
    process.env.CASINO_SUPABASE_KEY ||
    process.env.SUPABASE_KEY ||
    '';

  const list = [];
  if (envUrl && envKey) {
    list.push({ url: envUrl.replace(/\/$/, ''), key: envKey, source: 'env' });
  }
  list.push({
    url: DEFAULT_CASINO_URL,
    key: DEFAULT_CASINO_KEY,
    source: 'default_feed',
  });

  const seen = new Set();
  return list.filter((c) => {
    const id = `${c.url}|${c.key.slice(0, 12)}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

let resolvedCasinoPromise = null;

function casinoHeadersFor(key, extra = {}) {
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    ...extra,
  };
}

export async function pingCasinoFeed(config, gameId = 'bac_bo', timeoutMs = 4500) {
  try {
    const url =
      `${config.url}/rest/v1/bac_bo_rounds?select=id&game_id=eq.${gameId}` +
      '&order=round_timestamp.desc&limit=1';
    const res = await fetch(url, {
      headers: casinoHeadersFor(config.key),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 120);
      return { ok: false, status: res.status, detail, rounds: 0 };
    }
    const rows = await res.json();
    const count = Array.isArray(rows) ? rows.length : 0;
    return { ok: count > 0, status: res.status, rounds: count, detail: null };
  } catch (err) {
    return { ok: false, status: 0, rounds: 0, detail: err.message };
  }
}

/** Escolhe o feed com rounds reais (env primeiro, depois feed Evolution por defeito). */
export async function resolveCasinoConfig() {
  if (resolvedCasinoPromise) return resolvedCasinoPromise;

  resolvedCasinoPromise = (async () => {
    const candidates = casinoCandidates();
    for (const candidate of candidates) {
      const ping = await pingCasinoFeed(candidate);
      if (ping.ok) {
        console.log(`[casino] Feed activo (${candidate.source}): ${candidate.url}`);
        return { ...candidate, ping };
      }
      console.warn(
        `[casino] Feed indisponível (${candidate.source} ${candidate.url}):`,
        ping.status,
        ping.detail || 'sem rounds',
      );
    }

    const fallback = candidates[candidates.length - 1];
    console.warn('[casino] A usar feed por defeito — rounds podem estar vazios');
    return { ...fallback, ping: { ok: false, rounds: 0 } };
  })();

  return resolvedCasinoPromise;
}

export async function getCasinoHealth(gameId = 'bac_bo') {
  const candidates = casinoCandidates();
  const results = [];
  for (const candidate of candidates) {
    const ping = await pingCasinoFeed(candidate, gameId);
    results.push({
      source: candidate.source,
      url: candidate.url,
      ok: ping.ok,
      status: ping.status,
      rounds: ping.rounds,
      detail: ping.detail,
    });
  }
  const active = results.find((r) => r.ok) || null;
  return { active, candidates: results };
}

/** @deprecated use resolveCasinoConfig — mantido para imports antigos */
export const CASINO_SUPABASE_URL =
  process.env.CASINO_SUPABASE_URL || DEFAULT_CASINO_URL;

/** @deprecated */
export const CASINO_SUPABASE_KEY =
  process.env.CASINO_SUPABASE_KEY ||
  process.env.SUPABASE_KEY ||
  DEFAULT_CASINO_KEY;

export function casinoHeaders(extra = {}) {
  return casinoHeadersFor(CASINO_SUPABASE_KEY, extra);
}

export async function casinoFetch(path, options = {}) {
  const config = await resolveCasinoConfig();
  const url = path.startsWith('http') ? path : `${config.url}${path}`;
  const timeoutMs = process.env.VERCEL ? Math.min(options.timeoutMs || 4500, 4500) : options.timeoutMs || 12000;

  return fetch(url, {
    ...options,
    headers: {
      ...casinoHeadersFor(config.key, options.extraHeaders),
      ...(options.headers || {}),
    },
    signal: options.signal || AbortSignal.timeout(timeoutMs),
  });
}
