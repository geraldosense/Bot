import { useCallback, useEffect, useRef, useState } from 'react';
import {
  mapRowsToContext,
  pickActiveLiveSignal,
  shouldShowMonitoring,
} from '../../shared/casinoSignalSync.js';

const GAME_ID = import.meta.env.VITE_BACBO_GAME_ID || 'bac_bo';
const CASINO_URL =
  import.meta.env.VITE_CASINO_SUPABASE_URL || 'https://btyescbddoopbbuacyhd.supabase.co';
const CASINO_KEY =
  import.meta.env.VITE_CASINO_SUPABASE_KEY ||
  import.meta.env.VITE_SUPABASE_KEY ||
  'sb_publishable_eqZiBte_sQPi_YQQpGpl0w_7aMhJjgr';

const POLL_MS = Number(import.meta.env.VITE_CASINO_POLL_MS) || 1200;
const SCAN_LIMIT = 25;

const LIVE_SELECT =
  'id,signal_status,result,result_value,bet_recommendation,bet_safe,current_gale,gales,tie_protection,criado_em,sequence,entry_condition,raw_text,scoreboard_green,scoreboard_red,win_rate';

/**
 * Feed directo do mesmo Supabase que moneytix01 — fases em tempo real no cliente.
 * Complementa o snapshot do servidor (placar, histórico, alertas).
 */
export function useCasinoLiveFeed({ enabled = true, onResult } = {}) {
  const onResultRef = useRef(onResult);
  const lastStatusRef = useRef(null);
  const lastIdRef = useRef(null);
  const [liveSignal, setLiveSignal] = useState(null);
  const [monitoring, setMonitoring] = useState(true);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  const poll = useCallback(async () => {
    if (!enabled || !CASINO_KEY) return;

    try {
      const path = `/rest/v1/sinais?jogo=eq.${GAME_ID}&order=criado_em.desc&limit=${SCAN_LIMIT}&select=${LIVE_SELECT}`;
      const res = await fetch(`${CASINO_URL}${path}`, {
        headers: {
          apikey: CASINO_KEY,
          Authorization: `Bearer ${CASINO_KEY}`,
        },
        cache: 'no-store',
      });

      if (!res.ok) {
        setConnected(false);
        return;
      }

      const rows = await res.json();
      const context = mapRowsToContext(rows);
      const active = pickActiveLiveSignal(context);
      const showMonitoring = shouldShowMonitoring(active);

      setConnected(true);
      setLiveSignal(active);
      setMonitoring(showMonitoring);

      if (active?.signal_status === 'result') {
        const key = `${active.id}|result`;
        if (lastStatusRef.current !== key) {
          lastStatusRef.current = key;
          onResultRef.current?.(active);
        }
      } else if (active?.id !== lastIdRef.current) {
        lastIdRef.current = active?.id ?? null;
        if (active?.signal_status !== 'result') {
          lastStatusRef.current = active ? `${active.id}|${active.signal_status}` : null;
        }
      }
    } catch {
      setConnected(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setLiveSignal(null);
      setMonitoring(true);
      setConnected(false);
      return undefined;
    }

    poll();
    const timer = setInterval(poll, POLL_MS);
    return () => clearInterval(timer);
  }, [enabled, poll]);

  return {
    liveSignal,
    monitoring,
    connected,
    refresh: poll,
  };
}
