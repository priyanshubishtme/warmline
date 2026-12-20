const BASE = (import.meta.env.VITE_API_BASE || '/api').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function request(path, { method = 'GET', body, signal, token } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      signal,
      headers: {
        ...(body !== undefined && { 'content-type': 'application/json' }),
        ...(token && { 'x-warmline-token': token })
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Cannot reach the board right now. Check your connection and try again.', 0, null);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = data?.message || data?.error || `Request failed (${res.status})`;
    throw new ApiError(message, res.status, data);
  }
  if (!data) throw new ApiError('Invalid response. Check the API address.', res.status, null);
  return data;
}

export function boardQuery(filters) {
  const params = new URLSearchParams();
  if (filters.kind && filters.kind !== 'all') params.set('kind', filters.kind);
  if (filters.item && filters.item !== 'all') params.set('item', filters.item);
  if (filters.zone) params.set('zone', filters.zone);
  if (filters.radiusKm) params.set('radiusKm', String(filters.radiusKm));
  if (filters.customOnly) {
    params.set('customOnly', '1');
    if (filters.landmark) params.set('landmark', filters.landmark);
  }
  if (filters.q) params.set('q', filters.q);
  if (filters.sort) params.set('sort', filters.sort);
  return params.toString();
}

export const api = {
  profile: token => request('/profile', { token }),
  meta: () => request('/meta'),
  live: (signal) => request('/live', { signal }),
  board: (filters, signal) => request(`/posts?${boardQuery(filters)}`, { signal }),
  create: (payload) => request('/posts', { method: 'POST', body: payload }),
  match: (payload, signal) => request('/match', { method: 'POST', body: payload, signal }),
  claim: (id, payload) => request(`/posts/${id}/claim`, { method: 'POST', body: payload }),
  resolve: (id, token) => request(`/posts/${id}/resolve`, { method: 'POST', token }),
  own: (id, token) => request(`/posts/${id}`, { token }),
  thread: (id, token, signal) =>
    request(`/posts/${id}/messages`, { token, signal }),
  sendMessage: (id, token, text) =>
    request(`/posts/${id}/messages`, {
      token,
      method: 'POST',
      body: { text }
    })
};
