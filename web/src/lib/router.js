import { useCallback, useEffect, useState } from 'react';

export const ROUTES = ['board', 'matches', 'yours'];

export function parseHash(hash = '') {
  const raw = String(hash).replace(/^#\/?/, '');
  const [name, ...rest] = raw.split('/');
  const route = name === 'r' ? 'matches' : (ROUTES.includes(name) ? name : 'board');
  return { route, param: route === 'matches' ? rest[0] || null : null };
}

/**
 * A hash router small enough to read: #/board, #/matches/<requestId>, #/yours.
 * Real URLs mean the back button works, a tab is linkable, and the selected
 * request survives a refresh.
 */
export function useRouter() {
  const [state, setState] = useState(() => parseHash(typeof window === 'undefined' ? '' : window.location.hash));

  useEffect(() => {
    const onHash = () => setState(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHash);

    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((route, param = null, { replace = false, home = false } = {}) => {
    if (home) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
      setState(parseHash(''));
      return;
    }
    const next = `#/${route}${param ? `/${param}` : ''}`;
    if (window.location.hash === next) {
      setState(parseHash(next));
      return;
    }
    if (replace) {
      window.history.replaceState(null, '', next);
      setState(parseHash(next));
    } else {
      window.location.hash = next;
    }
  }, []);

  return { ...state, navigate };
}
