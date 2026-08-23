import { shouldShowMonitoring } from './casinoDataProvider.js';
import { scoreboardStore } from './scoreboardStore.js';
import { classifyPlayResult, buildPlayResultAlert, resolveAlertOutcome, MAX_GALES } from './playResult.js';
import { mergeSignalRecords, resolveEntryBet, reconcileSignalResult } from './signalBet.js';
import { isRobotHistorySignal, prepareRobotHistorySignal, attachLockedEntryBet } from './historyUtils.js';
import { senseSpotStore } from './senseSpotStore.js';

const MAX_HISTORY = 500;

/**
 * Motor de sinais — dados reais Evolution Bac Bo.
 * Placar = histórico persistente + sync casino (fonte única no servidor).
 */
export class SignalEngine {
  constructor(broadcast) {
    this.broadcast = broadcast;
    this.rounds = [];
    this.currentSignal = null;
    this.signalHistory = [];
    this.state = 'idle';
    this.casinoConnected = false;
    this.dataSource = 'evolution_casino';
    this.historyBootstrapped = false;
    this.liveContext = [];
    this.rebuildDayHistory([]);
  }

  async bootstrapHistory() {
    if (this.historyBootstrapped) return;
    this.historyBootstrapped = true;
    await senseSpotStore.init();
    scoreboardStore.purgeImportedPlays();
    await scoreboardStore.loadSenseSpotToday();
    this.rebuildDayHistory();
    this.emitHistory();
  }

  emit(type, data) {
    this.broadcast({ type, data, timestamp: new Date().toISOString() });
  }

  getScoreboard() {
    return scoreboardStore.getScoreboard();
  }

  emitScoreboard() {
    this.emit('scoreboard', this.getScoreboard());
  }

  emitState() {
    const monitoring = shouldShowMonitoring(this.currentSignal);
    this.state = this.resolveState(monitoring);

    this.emit('state', {
      state: this.state,
      signal: monitoring ? null : this.currentSignal,
      scoreboard: this.getScoreboard(),
      roundsCount: this.rounds.length,
      casinoConnected: this.casinoConnected,
      dataSource: this.dataSource,
      monitoring,
    });
  }

  resolveState(monitoring) {
    if (!this.casinoConnected) return 'disconnected';
    if (!this.currentSignal || monitoring) return 'idle';
    const s = this.currentSignal.signal_status;
    if (s === 'analyzing') return 'analyzing';
    if (s === 'confirmed') return 'confirmed';
    if (s === 'gale_update') return 'gale';
    if (s === 'result') return 'result';
    return 'idle';
  }

  /** Placar externo + ingestão completa das entradas do robô (a cada sync) */
  syncScoreboardData({ casinoScoreboard, todayResults = [], historyContext = [], liveContext = [] }) {
    if (liveContext.length) {
      this.liveContext = [...liveContext, ...this.liveContext].slice(-400);
    }
    if (todayResults.length || historyContext.length) {
      this.liveContext = [...historyContext, ...todayResults, ...this.liveContext].slice(-400);
    }

    let ingested = { changed: false, total: scoreboardStore.getPlays().length };
    if (todayResults.length) {
      ingested = scoreboardStore.ingestRobotResults(todayResults, this.liveContext);
    }

    const prevCount = this.signalHistory.length;
    this.rebuildDayHistory();

    if (casinoScoreboard) {
      scoreboardStore.syncCasinoTotals(casinoScoreboard);
    }
    this.emitScoreboard();

    if (ingested.changed || this.signalHistory.length !== prevCount) {
      this.emitHistory();
    }
  }

  playToHistorySignal(play) {
    if (!play?.id) return null;
    return {
      id: play.id,
      signal_status: 'result',
      result: play.result,
      created_date: play.at,
      bet: play.bet,
      entry_bet: play.entry_bet || play.bet,
      bet_recommendation: play.bet_recommendation || play.bet,
      sequence: play.sequence,
      entry_condition: play.entry_condition,
      result_value: play.result_value || null,
      scoreboard_green: play.scoreboard_green || 0,
      scoreboard_red: play.scoreboard_red || 0,
      win_rate: play.win_rate ?? null,
      tie_protection: play.tie_protection ?? false,
      current_gale: play.gale ?? 0,
      gales: play.maxGales ?? MAX_GALES,
    };
  }

  isHistoryResult(raw) {
    return isRobotHistorySignal(raw);
  }

  /** Reconstrói histórico do dia — SenseSpot + feed do robô (completo) */
  rebuildDayHistory() {
    const context = this.liveContext;
    const liveResults = context.filter((s) => isRobotHistorySignal(s));
    const candidates = [
      ...scoreboardStore.getPlays().map((p) => this.playToHistorySignal(p)),
      ...liveResults,
      ...this.signalHistory,
    ];

    const byId = new Map();
    for (const raw of candidates) {
      if (!this.isHistoryResult(raw)) continue;
      const prepared = prepareRobotHistorySignal(raw, context);
      if (!prepared) continue;
      const normalized = this.normalizeHistorySignal(prepared);
      if (!normalized) continue;
      const id = String(normalized.id);
      byId.set(id, byId.has(id) ? mergeSignalRecords(byId.get(id), normalized) : normalized);
    }

    const sorted = [...byId.values()].sort(
      (a, b) => new Date(b.created_date) - new Date(a.created_date),
    );

    const prevKey = this.signalHistory.map((s) => String(s.id)).join('|');
    const prevCount = this.signalHistory.length;
    this.signalHistory = sorted.slice(0, MAX_HISTORY);
    const nextKey = this.signalHistory.map((s) => String(s.id)).join('|');

    if (prevKey !== nextKey || this.signalHistory.length !== prevCount) {
      this.emit('history', this.signalHistory);
    }
  }

  /** Força reenvio do histórico completo aos clientes */
  emitHistory() {
    this.emit('history', this.signalHistory);
  }

  normalizeHistorySignal(raw) {
    if (!raw?.id) return null;
    if (!this.isHistoryResult(raw)) return null;

    const stored = scoreboardStore.getSignalMeta(raw.id);
    const merged = mergeSignalRecords(stored || {}, raw);
    const bet = resolveEntryBet(merged);

    return this.enrichSignal({
      ...merged,
      bet: merged.entry_bet || merged.bet || bet,
      entry_bet: merged.entry_bet || merged.bet || bet,
      bet_recommendation: merged.bet_recommendation || merged.entry_bet || merged.bet || bet,
      signal_status: 'result',
    });
  }

  dedupeHistory() {
    const byId = new Map();

    for (const item of this.signalHistory) {
      const id = String(item.id);
      if (!byId.has(id)) {
        byId.set(id, item);
        continue;
      }
      byId.set(id, mergeSignalRecords(byId.get(id), item));
    }

    this.signalHistory = [...byId.values()]
      .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
      .slice(0, MAX_HISTORY);
  }

  upsertHistorySignal(raw) {
    if (!this.isHistoryResult(raw)) return false;

    const signal = this.normalizeHistorySignal({ ...raw, signal_status: 'result' });
    if (!signal) return false;

    const id = String(signal.id);
    const idx = this.signalHistory.findIndex((s) => String(s.id) === id);

    if (idx >= 0) {
      this.signalHistory[idx] = mergeSignalRecords(this.signalHistory[idx], signal);
    } else {
      this.signalHistory.unshift(signal);
    }

    this.dedupeHistory();
    return true;
  }

  setCasinoScoreboard(casinoScoreboard) {
    if (!casinoScoreboard) return;
    scoreboardStore.syncCasinoTotals(casinoScoreboard);
    this.emitScoreboard();
  }

  setCasinoRounds(rounds, meta = {}) {
    this.rounds = rounds.slice(0, 500);
    this.emit('rounds', this.rounds);

    if (meta.newRounds?.length) {
      for (const r of meta.newRounds) {
        this.emit('round', r);
      }
    }
  }

  setCasinoSignal(signal, meta = {}) {
    if (!signal) {
      if (shouldShowMonitoring(this.currentSignal)) {
        this.currentSignal = null;
      }
      this.emitState();
      return;
    }

    if (meta.context?.length) {
      this.liveContext = [...meta.context, ...this.liveContext].slice(-400);
    }

    const prev = this.currentSignal;
    const samePlay = prev && String(prev.id) === String(signal.id);

    if (signal.signal_status === 'confirmed' && !samePlay) {
      scoreboardStore.consumePendingEntry();
      signal = {
        ...signal,
        entry_bet: signal.entry_bet || signal.bet || resolveEntryBet(signal),
        bet: signal.bet || resolveEntryBet(signal),
        bet_recommendation: signal.bet_recommendation || signal.bet_safe || resolveEntryBet(signal),
      };
    }

    if (signal.signal_status === 'confirmed' && !signal.entry_bet) {
      signal.entry_bet = signal.bet || resolveEntryBet(signal);
    }

    // Gale moneytix — nova linha/id; cor vem do confirmed anterior no contexto
    if (signal.signal_status === 'gale_update') {
      const ctx = meta.context?.length ? meta.context : this.liveContext;
      signal = attachLockedEntryBet(signal, ctx);

      if (!resolveEntryBet(signal) && prev?.signal_status === 'confirmed') {
        signal = {
          ...signal,
          entry_bet: prev.entry_bet || prev.bet || resolveEntryBet(prev),
          bet: prev.bet || prev.entry_bet || resolveEntryBet(prev),
          bet_recommendation: prev.bet_recommendation || prev.bet_safe || resolveEntryBet(prev),
          sequence: signal.sequence || prev.sequence,
          tie_protection: signal.tie_protection ?? prev.tie_protection,
          gales: signal.gales ?? prev.gales ?? 0,
        };
      }
    }

    if (['confirmed', 'gale_update'].includes(signal.signal_status)) {
      scoreboardStore.recordEntryIntent(signal);
    }

    const prevStatus = prev?.signal_status;
    this.currentSignal = this.enrichSignal(signal);

    if (signal.signal_status === 'result') {
      scoreboardStore.recordPlay(this.currentSignal);
      this.rebuildDayHistory();

      const prevKey = this.signalHistory.map((s) => String(s.id)).join('|');

      if (prevStatus !== 'result' || prevKey !== this.signalHistory.map((s) => String(s.id)).join('|')) {
        this.emitHistory();

        if (prevStatus !== 'result') {
          const outcome = resolveAlertOutcome(this.currentSignal);
          if (outcome) {
            this.emit('play_result', {
              outcome,
              signal: this.currentSignal,
              alert: buildPlayResultAlert(this.currentSignal, outcome),
            });
          }
        }
      }
    }

    this.emit('signal', this.currentSignal);
    this.emitState();
  }

  enrichSignal(signal) {
    const sb = scoreboardStore.getScoreboard();
    const assertividade = sb.winRate;
    const meetsTarget = sb.meetsTarget === true;
    const isAnalyzing = signal.signal_status === 'analyzing';
    const bet = isAnalyzing ? null : resolveEntryBet(signal);

    const enriched = {
      ...signal,
      bet: isAnalyzing ? null : signal.entry_bet || signal.bet || bet,
      entry_bet: isAnalyzing ? null : signal.entry_bet || signal.bet || bet,
      bet_recommendation: isAnalyzing
        ? signal.bet_recommendation || signal.bet_safe || null
        : signal.bet_recommendation || signal.bet_safe || signal.entry_bet || signal.bet || bet,
      ia_assertividade: assertividade,
      meets_assertivity_target: meetsTarget,
      confidence: meetsTarget ? assertividade : signal.confidence ?? null,
      analysis:
        signal.analysis ||
        (!isAnalyzing && bet
          ? {
              bet,
              betRecommendation: signal.bet_recommendation || signal.bet_safe || bet,
              reason: signal.entry_condition || 'Sinal confirmado pela mesa Evolution Bac Bo',
            }
          : null),
    };

    return signal.signal_status === 'result' ? reconcileSignalResult(enriched) : enriched;
  }

  setCasinoStatus(status) {
    this.casinoConnected = status.connected;
    this.dataSource = status.source || 'evolution_casino';
    this.emitState();
    this.emit('casino_status', status);
  }

  getSnapshot() {
    const monitoring = shouldShowMonitoring(this.currentSignal);
    const activePhases = ['confirmed', 'gale_update', 'result'];
    const forceShow = activePhases.includes(this.currentSignal?.signal_status);
    const effectiveMonitoring = forceShow ? false : monitoring;

    let playResult = null;
    if (this.currentSignal?.signal_status === 'result') {
      const outcome = resolveAlertOutcome(this.currentSignal);
      if (outcome) {
        playResult = {
          outcome,
          signal: this.currentSignal,
          alert: buildPlayResultAlert(this.currentSignal, outcome),
        };
      }
    }

    return {
      state: this.resolveState(effectiveMonitoring),
      signal: effectiveMonitoring ? null : this.currentSignal,
      rawSignal: this.currentSignal,
      monitoring: effectiveMonitoring,
      playResult,
      rounds: this.rounds.slice(0, 200),
      history: this.signalHistory,
      scoreboard: this.getScoreboard(),
      casinoConnected: this.casinoConnected,
      dataSource: this.dataSource,
    };
  }

  forceAnalyze() {
    this.emit('refresh_requested', { at: new Date().toISOString() });
  }
}
