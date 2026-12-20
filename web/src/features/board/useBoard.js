import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';

/** The board read, debounced on text search and cancelled on every change. */
export function useBoard(filters, { enabled, refreshKey = 0 }) {
  const [state, setState] = useState({ status: 'loading', posts: [], stats: { offers: 0, requests: 0 }, error: null });

  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    const delay = filters.q || filters.landmark ? 260 : 0;
    setState((current) => ({ ...current, status: current.posts.length ? current.status : 'loading', error: null }));

    const timer = setTimeout(() => {
      api
        .board(filters, controller.signal)
        .then((data) =>
          !controller.signal.aborted && setState({ status: 'ready', posts: data.posts, stats: data.stats, error: null })
        )
        .catch((error) => {
          if (error.name === 'AbortError') return;
          !controller.signal.aborted && setState({ status: 'error', posts: [], stats: { offers: 0, requests: 0 }, error: error.message });
        });
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters, enabled, refreshKey]);

  return state;
}
