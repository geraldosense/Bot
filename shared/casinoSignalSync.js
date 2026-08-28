/**
 * Lógica partilhada servidor + cliente — espelha o ciclo moneytix01 / geratips.
 * Uma linha por fase: analyzing → confirmed → gale_update → result.
 */

export const RESULT_WINDOW_MS = 22000;
export const MONITORING_CONFIRMED_MS = 120000;
export const MONITORING_GALE_MS = 120000;
export const MONITORING_DEFAULT_MS = 180000;

const PARTIAL_SCOREBOARD_MSG = 'Até agora estamos com';

export function isPartialScoreboardSignal(row) {
  const raw = row?.raw_message || row?.raw_text || '';
  return String(raw).includes(PARTIAL_SCOREBOARD_MSG);
}

function mapBetRecommendation(rec) {
  if (!rec) return null;
  const s = String(rec).toUpperCase();
  if (s.includes('AZUL') || s.includes('JOGADOR') || s === 'PLAYER') return 'Player';
  if (s.includes('VERMELHO') || s.includes('BANCA') || s.includes('CASA') || s === 'BANKER') {
    return 'Banker';
  }
  if (s.includes('EMPATE') || s === 'TIE') return 'Tie';
  if (rec === 'Player' || rec === 'Banker' || rec === 'Tie') return rec;
  return null;
}

export function parseBetFromRawText(raw) {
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

/** Cor que saiu na mesa — último emoji ou bloco após GREEN/SAIU (nunca o 1º emoji do raw) */
export function parseTableOutcomeFromRaw(raw) {
  if (!raw) return null;
  const text = String(raw);

  const tagged =
    text.match(
      /(?:SAIU|RESULTADO|COR\s+ACERTADA|GREEN|ACERTOU)[:\s—-]*([🔵🔴🟡]|Player|Banker|Tie|AZUL|VERMELHO|VERMELHA|EMPATE|JOGADOR|BANCA)/i,
    )?.[1] || null;
  if (tagged) {
    return mapBetRecommendation(tagged) || parseBetFromRawText(tagged);
  }

  const emojis = [...text.matchAll(/(🔵|🔴|🟡)/g)];
  if (emojis.length) {
    const last = emojis[emojis.length - 1][1];
    if (last === '🔵') return 'Player';
    if (last === '🔴') return 'Banker';
    if (last === '🟡') return 'Tie';
  }

  return null;
}

export function resolveEntryBet(signal) {
  if (!signal) return null;
  const candidates = [
    signal.entry_bet,
    signal.bet,
    signal.bet_recommendation,
    signal.bet_safe,
    signal.analysis?.bet,
    signal.analysis?.betRecommendation,
  ];
  for (const value of candidates) {
    const bet = mapBetRecommendation(value) || parseBetFromRawText(value);
    if (bet) return bet;
  }
  return null;
}

function parseResultFlag(row) {
  const raw = String(row?.result || '').toLowerCase();
  if (raw === 'green') return 'green';
  if (raw === 'loss' || raw === 'red') return 'loss';

  const rv = String(row?.result_value || '').toLowerCase();
  if (rv.includes('green') || rv.includes('acert') || rv.includes('win')) return 'green';
  if (rv.includes('loss') || rv.includes('red') || rv.includes('perd')) return 'loss';

  const text = String(row?.raw_text || row?.raw_message || '');
  const upper = text.toUpperCase();
  if (upper.includes('GREEN') || text.includes('✅') || upper.includes('ACERT')) return 'green';
  if (upper.includes('LOSS') || upper.includes('RED') || upper.includes('PERD') || text.includes('❌')) {
    return 'loss';
  }
  return null;
}

function parseOutcomeFromRawText(raw) {
  return parseTableOutcomeFromRaw(raw);
}

export function mapCasinoRow(row) {
  if (!row || isPartialScoreboardSignal(row)) return null;

  const signalStatus =
    row.signal_status === 'result' || row.signal_status === 'green'
      ? 'result'
      : row.signal_status || 'analyzing';

  const isAnalyzing = signalStatus === 'analyzing';
  const isResult = signalStatus === 'result';

  const betFromFields = resolveEntryBet(row);
  const bet =
    betFromFields ||
    (!isResult && !isAnalyzing ? parseBetFromRawText(row.raw_text) : null) ||
    mapBetRecommendation(row.bet_recommendation) ||
    mapBetRecommendation(row.bet_safe);

  const tableOutcome =
    row.result_value ||
    (isResult ? parseTableOutcomeFromRaw(row.raw_text) : null) ||
    null;

  return {
    id: row.id,
    signal_status: signalStatus,
    created_date: row.criado_em,
    criado_em: row.criado_em,
    bet: isAnalyzing ? null : bet,
    entry_bet: isAnalyzing ? null : bet,
    bet_recommendation: isAnalyzing
      ? row.bet_recommendation || row.bet_safe || null
      : row.bet_recommendation || row.bet_safe || bet,
    bet_safe: row.bet_safe,
    sequence: row.sequence,
    entry_condition: row.entry_condition,
    tie_protection: row.tie_protection === true || row.tie_protection === 'true',
    gales: Number(row.gales) || 3,
    current_gale: Number(row.current_gale) || 0,
    result: parseResultFlag(row) || (row.signal_status === 'green' ? 'green' : null),
    result_value: tableOutcome,
    actual_outcome: tableOutcome,
    scoreboard_green: Number(row.scoreboard_green) || 0,
    scoreboard_red: Number(row.scoreboard_red) || 0,
    win_rate: row.win_rate,
    raw_message: row.raw_text,
    source: 'evolution_casino',
  };
}

function signalTime(signal) {
  return new Date(signal?.created_date || signal?.criado_em || 0).getTime();
}

function hasNewerStatus(signal, context, status) {
  const t = signalTime(signal);
  return context.some((s) => s.signal_status === status && signalTime(s) > t);
}

/** Bloqueia cor da entrada — gale/result usam nova linha sem bet fields */
export function attachLockedEntryBet(signal, contextSignals = []) {
  const locked = resolveEntryBet(signal);
  if (locked) {
    return {
      ...signal,
      entry_bet: locked,
      bet: locked,
      bet_recommendation: signal.bet_recommendation || signal.bet_safe || locked,
    };
  }

  const createdMs = signalTime(signal);
  if (!Number.isFinite(createdMs)) return signal;

  let priorEntry = null;
  let bestMs = -Infinity;

  for (const s of contextSignals) {
    if (!['confirmed', 'gale_update'].includes(s.signal_status)) continue;
    const ms = signalTime(s);
    if (ms >= createdMs) continue;
    if (!resolveEntryBet(s)) continue;
    const score = ms + (s.signal_status === 'confirmed' ? 1_000_000 : 0);
    if (score > bestMs) {
      bestMs = score;
      priorEntry = s;
    }
  }

  if (!priorEntry) return signal;
  const bet = resolveEntryBet(priorEntry);
  if (!bet) return signal;

  return {
    ...signal,
    entry_bet: bet,
    bet,
    bet_recommendation: priorEntry.bet_recommendation || priorEntry.bet_safe || bet,
    sequence: signal.sequence || priorEntry.sequence,
    tie_protection: signal.tie_protection ?? priorEntry.tie_protection,
    gales: signal.gales ?? priorEntry.gales ?? 3,
  };
}

function enrichActiveSignal(active, context) {
  if (!active) return null;
  if (['gale_update', 'result'].includes(active.signal_status) && !resolveEntryBet(active)) {
    return attachLockedEntryBet(active, context);
  }
  return active;
}

/** Escolhe sinal activo pelo topo do feed — nunca reutiliza confirmed/gale antigo */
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

/** Quando mostrar satélite ANALISANDO vs sinal activo — alinhado moneytix */
export function shouldShowMonitoring(signal) {
  if (!signal) return true;

  const ageMs = Date.now() - signalTime(signal);

  if (signal.signal_status === 'analyzing') return true;
  if (signal.signal_status === 'confirmed') return ageMs > MONITORING_CONFIRMED_MS;
  if (signal.signal_status === 'result') return ageMs > RESULT_WINDOW_MS;
  if (signal.signal_status === 'gale_update') return ageMs > MONITORING_GALE_MS;
  return ageMs > MONITORING_DEFAULT_MS;
}

export function mapRowsToContext(rows) {
  const context = [];
  for (const row of rows || []) {
    const mapped = mapCasinoRow(row);
    if (mapped) context.push(mapped);
  }
  return context;
}
