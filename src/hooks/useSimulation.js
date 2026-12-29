import { useCallback, useEffect, useRef, useState } from 'react';

/** Corre os cálculos pesados fora do ecrã principal, para a página não prender. */
export function useSimulation(type) {
  const workerRef = useRef(null);
  const requestRef = useRef(0);
  const [state, setState] = useState({ running: false, progress: 0, result: null, error: null });

  useEffect(() => {
    const worker = new Worker(new URL('../workers/simulation.worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.id !== requestRef.current) return;
      if (data.progress !== undefined) setState((s) => ({ ...s, progress: data.progress }));
      else setState((s) => ({ running: false, progress: 1, result: data.result ?? s.result, error: data.error ?? null }));
    };
    worker.onerror = () => setState((s) => ({ ...s, running: false, error: 'O cálculo parou. Volta a tentar.' }));
    workerRef.current = worker;
    return () => worker.terminate();
  }, []);

  const run = useCallback(
    (payload) => {
      requestRef.current += 1;
      setState((s) => ({ ...s, running: true, progress: 0, error: null }));
      workerRef.current?.postMessage({ id: requestRef.current, type, payload });
    },
    [type],
  );

  return { ...state, run };
}
