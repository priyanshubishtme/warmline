const BASE_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };

export function json(statusCode, body) {
  const headers = { ...BASE_HEADERS };
  // API Gateway HTTP API already answers preflights when CorsConfiguration is
  // set, so the Lambda only sets the origin header when we are serving locally.
  if (process.env.CORS_ORIGIN) headers['access-control-allow-origin'] = process.env.CORS_ORIGIN;
  return { statusCode, headers, body: JSON.stringify(body) };
}

export function parseJson(rawBody) {
  if (!rawBody) return {};
  if (typeof rawBody === 'object') return rawBody;
  const text = String(rawBody).trim();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Wrap a handler so an unexpected throw still returns JSON the UI can read. */
export function wrap(fn) {
  return async (event = {}) => {
    try {
      const result = await fn(event);
      if (result && typeof result.statusCode === 'number') {
        const headers = { ...BASE_HEADERS };
        if (process.env.CORS_ORIGIN) headers['access-control-allow-origin'] = process.env.CORS_ORIGIN;
        return { ...result, headers: { ...headers, ...(result.headers || {}) } };
      }
      return json(200, result ?? {});
    } catch (err) {
      console.error('[handler] unhandled error', err);
      return json(500, { error: 'internal_error', message: 'Something broke on our side. Try again.' });
    }
  };
}

export function pathParam(event, name) {
  return event?.pathParameters?.[name] ?? null;
}

export function queryParams(event) {
  return event?.queryStringParameters ?? {};
}
