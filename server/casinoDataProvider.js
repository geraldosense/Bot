import { normalizeOutcome, OUTCOMES } from './analyzer.js';
import { dayStartIso } from './dayKey.js';
import { calcWinRate } from './playResult.js';
import { resolveSignalBet, reconcileSignalResult } from './signalBet.js';
import { casinoFetch, resolveCasinoConfig } from './casinoSupabase.js';
import {
  isPartialScoreboardSignal,
  isRobotHistorySignal,
  filterRobotHistorySignals,
  attachLockedEntryBet,
} from './historyUtils.js';
import { resolveEntryBet } from './signalBet.js';

const GAME_ID = process.env.BACBO_GAME_ID || 'bac_bo';

function casinoTimeoutMs(preferred = 12000) {
  return process.env.VERCEL ? Math.min(preferred, 4500) : preferred;
}

const SINAL_RESULT_SELECT =
  'id,signal_status,result,result_value,bet_recommendation,bet_safe,current_gale,gales,tie_protection,criado_em,sequence,entry_condition,raw_text,scoreboard_green,scoreboard_red,win_rate';

const SINAL_CONTEXT_SELECT =
  'id,signal_status,sequence,criado_em,bet_recommendation,bet_safe,raw_text,entry_condition';

const HISTORY_PAGE_SIZE = 200;

/** Paginação Supabase — busca todas as páginas */
async function fetchAllSupabaseRows(basePath, { pageSize = HISTORY_PAGE_SIZE, timeoutMs = 20000 } = {}) {
  const rows = [];
  let offset = 0;

  while (true) {
    const sep = basePath.includes('?') ? '&' : '?';
    const path = `${basePath}${sep}limit=${pageSize}&offset=${offset}`;
    const res = await casinoFetch(path, { timeoutMs: casinoTimeoutMs(timeoutMs) });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Supabase ${res.status}: ${body.slice(0, 200)}`);
    }

    const batch = await res.json();
    if (!Array.isArray(batch) || !batch.length) break;

    rows.push(...batch);
    if (batch.length < pageSize) break;
    offset += pageSize;
  }

  return rows;
}

export async function fetchCasinoRounds(gameId = GAME_ID, limit = 200) {
  try {
    await resolveCasinoConfig();
    const path =
      `/rest/v1/bac_bo_rounds?select=id,outcome,multiplier,round_timestamp,game_id` +
      `&game_id=eq.${gameId}&order=round_timestamp.desc&limit=${limit}`;
    const res = await casinoFetch(path);
    if (!res.ok) return [];
    const data = await res.json();
    return data
      .map((r) => ({
        id: String(r.id),
        game_id: r.game_id || gameId,
        outcome: normalizeOutcome(r.outcome),
        multiplier: r.multiplier,
        round_timestamp: r.round_timestamp,
        created_at: r.round_timestamp,
        source: 'evolution_casino',
      }))
      .filter((r) => r.outcome);
  } catch (err) {
    console.error('[casino] Erro ao buscar rounds:', err.message);
    return [];
  }
}

const RESULT_WINDOW_MS = 22000;

function signalTime(signal) {
  return new Date(signal?.created_date || signal?.criado_em || 0).getTime();
}

function hasNewerStatus(signal, context, status) {
  const t = signalTime(signal);
  return context.some((s) => s.signal_status === status && signalTime(s) > t);
}

function enrichActiveSignal(active, context) {
  if (!active) return null;
  if (['gale_update', 'result'].includes(active.signal_status) && !resolveEntryBet(active)) {
    return attachLockedEntryBet(active, context);
  }
  return active;
}

/**
 * Escolhe o sinal activo pelo topo do feed (mais recente).
 * Nunca reutiliza confirmed/gale antigos se já existir analyzing mais novo (= novo ciclo).
 */
export function pickActiveLiveSignal(context) {
  if (!context?.length) return null;

  const newest = context[0];
  const now = Date.now();

  if (newest.signal_status === 'analyzing') {
    return newest;
  }

  if (newest.signal_status === 'result') {
    const ageMs = now - signalTime(newest);
    if (ageMs <= RESULT_WINDOW_MS) {
      return enrichActiveSignal(newest, context);
    }
    const analyzing = context.find(
      (s) => s.signal_status === 'analyzing' && signalTime(s) > signalTime(newest),
    );
    return analyzing || null;
  }

  if (newest.signal_status === 'gale_update') {
    if (hasNewerStatus(newest, context, 'analyzing')) {
      return context.find((s) => s.signal_status === 'analyzing') || null;
    }
    return enrichActiveSignal(newest, context);
  }

  if (newest.signal_status === 'confirmed') {
    if (hasNewerStatus(newest, context, 'analyzing')) {
      return context.find((s) => s.signal_status === 'analyzing') || null;
    }
    return newest;
  }

  return null;
}

function parseBetFromRawText(raw) {
  if (!raw) return null;
  const text = String(raw);
  const upper = text.toUpperCase();
  if (text.includes('🔵') || upper.includes('AZUL') || upper.includes('JOGADOR')) return 'Player';
  if (text.includes('🔴') || upper.includes('VERMELHO') || upper.includes('BANCA') || upper.includes('CASA')) {
    return 'Banker';
  }
  if (text.includes('🟡') || upper.includes('EMPATE') || upper.includes('TIE')) return 'Tie';
  return null;
}

/** Feed ao vivo — mesmo Supabase que moneytix01 / geratips */
export async function fetchLatestCasinoSignal(gameId = GAME_ID, scanLimit = 25) {
  try {
    await resolveCasinoConfig();
    const path = `/rest/v1/sinais?jogo=eq.${gameId}&order=criado_em.desc&limit=${scanLimit}`;
    const res = await casinoFetch(path);
    if (!res.ok) return { signal: null, context: [] };
    const data = await res.json();
    if (!data?.length) return { signal: null, context: [] };

    const context = [];
    for (const row of data) {
      if (isPartialScoreboardSignal({ raw_message: row.raw_text })) continue;
      const mapped = mapCasinoSignal(row);
      if (mapped) context.push(mapped);
    }

    const active = pickActiveLiveSignal(context);
    return { signal: active, context };
  } catch (err) {
    console.error('[casino] Erro ao buscar sinal:', err.message);
    return { signal: null, context: [] };
  }
}

/** Placar diário — último sinal com scoreboard_green preenchido pela IA */
export async function fetchCasinoScoreboard(gameId = GAME_ID) {
  try {
    await resolveCasinoConfig();
    const path =
      `/rest/v1/sinais?jogo=eq.${gameId}` +
      `&scoreboard_green=gt.0&order=criado_em.desc&limit=1` +
      `&select=scoreboard_green,scoreboard_red,win_rate,criado_em`;

    const res = await casinoFetch(path);
    if (!res.ok) return null;

    const data = await res.json();
    if (!data?.length) return null;

    return mapScoreboardRow(data[0], gameId);
  } catch (err) {
    console.error('[casino] Erro ao buscar placar:', err.message);
    return null;
  }
}

/** Resultados do dia — cada entrada finalizada pelo robô */
export async function fetchTodayResultSignals(gameId = GAME_ID) {
  const bundle = await fetchTodayHistoryBundle(gameId);
  return bundle.results;
}

/** Todos os resultados do dia — paginado, colunas válidas do Supabase */
export async function fetchTodayHistoryBundle(gameId = GAME_ID) {
  try {
    await resolveCasinoConfig();
    const iso = dayStartIso();
    const base = `/rest/v1/sinais?jogo=eq.${gameId}&criado_em=gte.${encodeURIComponent(iso)}`;

    const [resultRows, contextRows] = await Promise.all([
      fetchAllSupabaseRows(
        `${base}&signal_status=eq.result&order=criado_em.desc&select=${SINAL_RESULT_SELECT}`,
      ),
      fetchAllSupabaseRows(
        `${base}&signal_status=in.(result,confirmed,gale_update)&order=criado_em.desc&select=${SINAL_CONTEXT_SELECT}`,
        { pageSize: 300 },
      ),
    ]);

    const context = contextRows.map(mapCasinoSignal).filter(Boolean);
    const rawResults = resultRows.map(mapCasinoSignal).filter(Boolean);
    const results = filterRobotHistorySignals(rawResults, context);

    if (results.length > 0) {
      console.log(`[casino] Histórico do dia: ${results.length} entradas do robô`);
    }

    return { results, context };
  } catch (err) {
    console.error('[casino] Erro ao buscar histórico do dia:', err.message);
    return { results: [], context: [] };
  }
}

export function mapScoreboardRow(row, gameId = GAME_ID) {
  if (!row) return null;

  const greens = Number(row.scoreboard_green) || 0;
  const reds = Number(row.scoreboard_red) || 0;

  return {
    greens,
    reds,
    winRate: calcWinRate(greens, reds),
    gameId,
    source: 'casino_ia',
    updatedAt: row.criado_em,
  };
}

function mapBetRecommendation(rec) {
  if (!rec) return null;
  const s = String(rec).toUpperCase();
  if (s.includes('AZUL') || s.includes('JOGADOR') || s === 'PLAYER') return 'Player';
  if (s.includes('VERMELHO') || s.includes('BANCA') || s.includes('CASA') || s === 'BANKER') return 'Banker';
  if (s.includes('EMPATE') || s === 'TIE') return 'Tie';
  if (rec === 'Player' || rec === 'Banker' || rec === 'Tie') return rec;
  return null;
}

function resolveIaConfidence(row, signalStatus, bet) {
  if (!bet || !['confirmed', 'gale_update'].includes(signalStatus)) return null;

  const g = Number(row.scoreboard_green) || 0;
  const r = Number(row.scoreboard_red) || 0;
  const total = g + r;
  if (total > 0) return calcWinRate(g, r);

  return null;
}

export function mapCasinoSignal(row) {
  if (!row) return null;

  const bet = resolveSignalBet(row) || parseBetFromRawText(row.raw_text);
  const tieProtection =
    row.tie_protection === true ||
    row.tie_protection === 'true' ||
    String(row.tie_protection).toLowerCase() === 'true';

  const signalStatus =
    row.signal_status === 'result' || row.signal_status === 'green'
      ? 'result'
      : row.signal_status || 'analyzing';

  const isAnalyzing = signalStatus === 'analyzing';

  if (isPartialScoreboardSignal({ raw_message: row.raw_text })) {
    return null;
  }

  const mapped = reconcileSignalResult({
    id: row.id,
    signal_status: signalStatus,
    created_date: row.criado_em,
    bet: isAnalyzing ? null : bet,
    entry_bet: isAnalyzing ? null : bet,
    bet_recommendation: isAnalyzing
      ? row.bet_recommendation || row.bet_safe || null
      : row.bet_recommendation || row.bet_safe || bet,
    bet_safe: row.bet_safe,
    sequence: row.sequence,
    entry_condition: row.entry_condition,
    tie_protection: tieProtection,
    gales: Number(row.gales) || 3,
    current_gale: Number(row.current_gale) || 0,
    result: parseResultFlag(row) || (row.signal_status === 'green' ? 'green' : null),
    result_value: row.result_value || parseOutcomeFromRawText(row.raw_text) || null,
    actual_outcome: row.result_value || parseOutcomeFromRawText(row.raw_text) || null,
    scoreboard_green: Number(row.scoreboard_green) || 0,
    scoreboard_red: Number(row.scoreboard_red) || 0,
    win_rate: row.win_rate,
    raw_message: row.raw_text,
    source: 'evolution_casino',
    confidence: resolveIaConfidence(row, signalStatus, bet),
    ia_assertividade: resolveIaConfidence(row, signalStatus, bet),
    analysis:
      !isAnalyzing && bet
        ? {
            bet,
            betRecommendation: row.bet_recommendation || row.bet_safe,
            reason: row.entry_condition || 'Sinal confirmado pela mesa Evolution Bac Bo',
            entryCondition: row.sequence?.split(' ').pop() || OUTCOMES[bet]?.emoji,
          }
        : null,
  });

  return mapped;
}

function parseResultFlag(row) {
  const raw = String(row?.result || '').toLowerCase();
  if (raw === 'green') return 'green';
  if (raw === 'loss' || raw === 'red') return 'loss';

  const rv = String(row?.result_value || '').toLowerCase();
  if (rv.includes('green') || rv.includes('acert') || rv.includes('win')) return 'green';
  if (rv.includes('loss') || rv.includes('red') || rv.includes('perd')) return 'loss';

  const text = String(row?.raw_text || '');
  const upper = text.toUpperCase();
  if (upper.includes('GREEN') || text.includes('✅') || upper.includes('ACERT')) return 'green';
  if (upper.includes('LOSS') || upper.includes('RED') || upper.includes('PERD') || text.includes('❌')) {
    return 'loss';
  }

  return null;
}

function parseOutcomeFromRawText(raw) {
  if (!raw) return null;
  const text = String(raw);
  if (text.includes('🔵') || /\(🔵\)/.test(text)) return 'Player';
  if (text.includes('🔴') || /\(🔴\)/.test(text)) return 'Banker';
  if (text.includes('🟡') || /\(🟡\)/.test(text)) return 'Tie';
  return null;
}

/** Quando mostrar monitoramento vs sinal activo (alinhado ao ciclo moneytix) */
export function shouldShowMonitoring(signal) {
  if (!signal) return true;

  const ageMs = Date.now() - new Date(signal.created_date).getTime();

  if (signal.signal_status === 'analyzing') return true;
  if (signal.signal_status === 'confirmed') return ageMs > 120000;
  if (signal.signal_status === 'result') return ageMs > 20000;
  if (signal.signal_status === 'gale_update') return ageMs > 120000;
  return ageMs > 180000;
}

/** Versão rápida para Vercel Hobby (10s) — uma página, sem paginação completa */
export async function fetchTodayHistoryBundleLight(gameId = GAME_ID, limit = 80) {
  try {
    await resolveCasinoConfig();
    const iso = dayStartIso();
    const base = `/rest/v1/sinais?jogo=eq.${gameId}&criado_em=gte.${encodeURIComponent(iso)}`;

    const [resultRes, contextRes] = await Promise.all([
      casinoFetch(
        `${base}&signal_status=eq.result&order=criado_em.desc&limit=${limit}&select=${SINAL_RESULT_SELECT}`,
        { timeoutMs: 4000 },
      ),
      casinoFetch(
        `${base}&signal_status=in.(result,confirmed,gale_update)&order=criado_em.desc&limit=${limit}&select=${SINAL_CONTEXT_SELECT}`,
        { timeoutMs: 4000 },
      ),
    ]);

    const resultRows = resultRes.ok ? await resultRes.json() : [];
    const contextRows = contextRes.ok ? await contextRes.json() : [];
    const context = contextRows.map(mapCasinoSignal).filter(Boolean);
    const rawResults = (Array.isArray(resultRows) ? resultRows : []).map(mapCasinoSignal).filter(Boolean);
    const results = filterRobotHistorySignals(rawResults, context);
    return { results, context };
  } catch (err) {
    console.error('[casino] Histórico light:', err.message);
    return { results: [], context: [] };
  }
}

function signalFingerprint(signal) {
  if (!signal) return '';
  return [
    signal.id,
    signal.signal_status,
    signal.bet_recommendation,
    signal.bet_safe,
    signal.entry_bet,
    signal.bet,
    signal.current_gale,
    signal.result,
  ].join('|');
}

export class CasinoDataProvider {
  constructor({ onRounds, onSignal, onStatus, onSyncScoreboard }) {
    this.onRounds = onRounds;
    this.onSignal = onSignal;
    this.onStatus = onStatus;
    this.onSyncScoreboard = onSyncScoreboard;
    this.seenRoundIds = new Set();
    this.lastSignalId = null;
    this.lastSignalFingerprint = null;
    this.connected = false;
    this.initialized = false;
    this.pollTimer = null;
    this.gameId = GAME_ID;
  }

  async start() {
    console.log('[casino] Ligado à mesa Evolution Bac Bo via Supabase');
    await this.sync();
    this.pollTimer = setInterval(() => this.sync(), 2000);
  }

  stop() {
    if (this.pollTimer) clearInterval(this.pollTimer);
  }

  async sync(options = {}) {
    const light = options.light || process.env.VERCEL;
    const roundLimit = light ? 80 : 200;

    await resolveCasinoConfig();

    const [rounds, liveFeed] = await Promise.all([
      fetchCasinoRounds(this.gameId, roundLimit),
      fetchLatestCasinoSignal(this.gameId),
    ]);
    const signal = liveFeed.signal;
    const liveContext = liveFeed.context;

    this.applyRounds(rounds);

    const [scoreboard, historyBundle] = await Promise.all([
      fetchCasinoScoreboard(this.gameId),
      light ? fetchTodayHistoryBundleLight(this.gameId) : fetchTodayHistoryBundle(this.gameId),
    ]);

    this.onSyncScoreboard?.({
      casinoScoreboard: scoreboard,
      todayResults: historyBundle.results,
      historyContext: [...liveContext, ...historyBundle.context].slice(0, 400),
      liveContext,
    });

    if (signal) {
      const fp = signalFingerprint(signal);
      const isNewId = signal.id !== this.lastSignalId;
      this.lastSignalFingerprint = fp;
      this.lastSignalId = signal.id;
      this.onSignal(signal, { isNew: isNewId, context: liveContext });
    } else if (this.lastSignalFingerprint) {
      this.lastSignalFingerprint = null;
      this.lastSignalId = null;
      this.onSignal(null, { cleared: true });
    }

    this.onStatus({
      connected: this.connected,
      roundsCount: rounds.length,
      source: 'evolution_casino',
      monitoring: shouldShowMonitoring(signal),
      latestSignalId: signal?.id ?? null,
      latestBet: signal?.bet_recommendation || signal?.bet_safe || signal?.entry_bet || null,
    });
  }

  applyRounds(rounds) {
    if (rounds.length > 0) {
      this.connected = true;
      const newRounds = [];

      for (const r of [...rounds].reverse()) {
        if (!this.seenRoundIds.has(r.id)) {
          this.seenRoundIds.add(r.id);
          newRounds.push(r);
        }
      }

      this.onRounds(rounds, {
        newRounds: this.initialized ? newRounds : [],
        initial: !this.initialized,
      });
      this.initialized = true;
    } else {
      this.connected = false;
    }
  }
}
