import { wrap, pathParam, parseJson } from '../core/http.mjs';
import { storeFromEnv } from '../core/store-factory.mjs';
import { listThread, postMessage } from '../core/service.mjs';

export const handler = wrap(async (event) => {
  const id = pathParam(event, 'id');
  const store = storeFromEnv();
  if (event.requestContext?.http?.method === 'POST') {
    const body = parseJson(event.body);
    if (body === null) return { statusCode: 400, body: JSON.stringify({ error: 'bad_json' }) };
    return postMessage(store, id, body, event.headers?.['x-warmline-token']);
  }
  return listThread(store, id, event.headers?.['x-warmline-token']);
});
