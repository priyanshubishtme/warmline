import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api.js';

/**
 * Campus conditions. Refetched every ten minutes (the API caches upstream for
 * the same window) and on tab focus, so the board reflects the real weather
 * without hammering a third party.
 */
export function useLive() {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });

  const load = useCallback(async (signal) => {
    try {
      const data = await api.live(signal);
      setState({ status: 'ready', data, error: null });
    } catch (error) {
      if (error.name === 'AbortError') return;
      setState((current) => ({ status: current.data ? 'ready' : 'error', data: current.data, error: error.message }));
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    const timer = setInterval(() => load(), 10 * 60 * 1000);
    const onFocus = () => load();
    window.addEventListener('focus', onFocus);
    return () => {
      controller.abort();
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [load]);

  return { ...state, reload: () => load() };
}
