import { useEffect, useMemo, useState } from 'react';
import { isMonitoringAnalysis } from '../utils/bacBoStats';
import { resolveAlertOutcome } from '../utils/playResult';
import { reconcileHistorySignal } from '../utils/signalResult';
import { RESULT_WINDOW_MS } from '../../shared/casinoSignalSync.js';
import { useWebSocket } from '../hooks/useWebSocket';
import { useCasinoLiveFeed } from '../hooks/useCasinoLiveFeed';
import { useResultAlerts } from '../hooks/useResultAlerts';
import BacBoAIPanel from '../components/BacBoAIPanel';
import SignalHistory from '../components/SignalHistory';
import SignalResultAlert from '../components/SignalResultAlert';
import BottomNav from '../components/BottomNav';

/** Página dedicada do robô — só abre via botão no Dashboard */
export default function BacBo() {
  const { alert, dismiss, handlePlayResult, handleHistory, handleSnapshot } = useResultAlerts();

  const { connected, snapshot, refreshHistory } = useWebSocket({
    onPlayResult: handlePlayResult,
    onHistory: handleHistory,
    onSnapshot: handleSnapshot,
  });

  const handleLiveResult = (signal) => {
    const outcome = resolveAlertOutcome(signal);
    if (outcome) handlePlayResult({ signal, outcome });
  };

  const { liveSignal, monitoring: liveMonitoring, connected: liveFeedConnected } = useCasinoLiveFeed({
    enabled: connected,
    onResult: handleLiveResult,
  });

  useEffect(() => {
    if (!connected) return;
    refreshHistory();
    const timer = setInterval(refreshHistory, 3000);
    return () => clearInterval(timer);
  }, [connected, refreshHistory]);

  const monitoring = liveSignal != null ? liveMonitoring : snapshot.monitoring;

  const [heldResult, setHeldResult] = useState(null);

  const mergedRaw = liveSignal ?? snapshot.rawSignal ?? snapshot.signal;

  useEffect(() => {
    if (mergedRaw?.signal_status === 'result') {
      setHeldResult(reconcileHistorySignal(mergedRaw));
      return undefined;
    }
    if (!heldResult) return undefined;

    const age = Date.now() - new Date(heldResult.created_date).getTime();
    const remaining = RESULT_WINDOW_MS - age;
    if (remaining <= 0) {
      setHeldResult(null);
      return undefined;
    }

    const timer = setTimeout(() => setHeldResult(null), remaining);
    return () => clearTimeout(timer);
  }, [mergedRaw?.id, mergedRaw?.signal_status, mergedRaw?.result, heldResult?.id]);

  const displaySignal = useMemo(() => {
    const enrich = (sig) => {
      if (!sig) return null;
      let normalized = reconcileHistorySignal(sig);
      const fromHistory = snapshot.history?.find((h) => String(h.id) === String(sig.id));
      if (fromHistory) {
        normalized = reconcileHistorySignal({ ...fromHistory, ...normalized });
      }
      return normalized;
    };

    if (mergedRaw?.signal_status === 'result') {
      return enrich(mergedRaw);
    }
    if (heldResult) {
      const age = Date.now() - new Date(heldResult.created_date).getTime();
      if (age <= RESULT_WINDOW_MS) return heldResult;
    }
    return monitoring ? null : mergedRaw;
  }, [mergedRaw, heldResult, monitoring, snapshot.history]);

  const showingResult = displaySignal?.signal_status === 'result';
  const showMonitoring =
    !showingResult &&
    (monitoring || isMonitoringAnalysis(mergedRaw, monitoring));
  const casinoConnected = snapshot.casinoConnected || liveFeedConnected;

  return (
    <div
      className="min-h-screen pb-28"
      style={{
        background: 'radial-gradient(ellipse at 50% 0%, #0A1F0A 0%, #050505 50%, #000 100%)',
      }}
    >
      <SignalResultAlert alert={alert} onDismiss={dismiss} />

      <div className="max-w-lg mx-auto px-3 pt-3 space-y-4">
        <BacBoAIPanel
          signal={displaySignal}
          showMonitoring={showMonitoring}
          rounds={snapshot.rounds}
          scoreboard={snapshot.scoreboard}
          casinoConnected={casinoConnected}
          wsConnected={connected}
        />

        <SignalHistory
          history={snapshot.history}
          scoreboard={snapshot.scoreboard}
          variant="robot"
          title="Histórico de Entradas"
          limit={500}
          defaultExpanded
          showVerMais={false}
          maxHeight={520}
          live={connected && casinoConnected}
        />
      </div>
      <BottomNav />
    </div>
  );
}
