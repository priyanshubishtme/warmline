import { wrap, parseJson } from '../core/http.mjs';
import { storeFromEnv } from '../core/store-factory.mjs';
import { createPost } from '../core/service.mjs';

export const handler = wrap(async (event) => {
  const body = parseJson(event.body);
  if (body === null) return { statusCode: 400, body: JSON.stringify({ error: 'bad_json', message: 'Send JSON.' }) };
  return createPost(storeFromEnv(), body);
});
