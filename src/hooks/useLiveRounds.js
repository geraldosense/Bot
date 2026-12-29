import { useEffect, useState } from 'react';
import { useAuth, authHeaders } from '../context/AuthContext';
import { fetchJson } from '../lib/api';

const USE_POLLING = import.meta.env.VITE_SIGNAL_MODE === 'poll';
const POLL_MS = 2000;

function socketUrl(token) {
  const { protocol, hostname, host } = window.location;
  const target = import.meta.env.DEV ? `${hostname}:3001` : host;
  return `${protocol === 'https:' ? 'wss' : 'ws'}://${target}?token=${encodeURIComponent(token)}`;
}

/** Rondas reais da mesa. status: loading | live | offline | unconfigured | locked */
export function useLiveRounds() {
  const { token, isVip } = useAuth();
  const [feed, setFeed] = useState({ status: 'loading', rounds: [] });

  useEffect(() => {
    if (!token || !isVip) {
      setFeed({ status: 'locked', rounds: [] });
      return undefined;
    }
    let active = true;
    let timer;
    let socket;
    const apply = (data) => active && setFeed({ status: data.status, rounds: data.rounds || [] });
    const lost = () => active && setFeed((prev) => ({ ...prev, status: 'offline' }));

    if (USE_POLLING) {
      const poll = async () => {
        try {
          apply(await fetchJson('/api/rounds', { headers: authHeaders(token) }));
        } catch {
          lost();
        }
        if (active) timer = setTimeout(poll, POLL_MS);
      };
      poll();
    } else {
      const connect = () => {
        socket = new WebSocket(socketUrl(token));
        socket.onmessage = (event) => {
          const message = JSON.parse(event.data);
          if (message.type === 'rounds') apply(message.data);
        };
        socket.onclose = () => {
          lost();
          if (active) timer = setTimeout(connect, 4000);
        };
      };
      connect();
    }

    return () => {
      active = false;
      clearTimeout(timer);
      socket?.close();
    };
  }, [token, isVip]);

  return feed;
}
