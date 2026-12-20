import { wrap, parseJson, pathParam } from '../core/http.mjs';
import { storeFromEnv } from '../core/store-factory.mjs';
import { claimPost } from '../core/service.mjs';

export const handler = wrap(async (event) => {
  const body = parseJson(event.body) ?? {};
  return claimPost(storeFromEnv(), pathParam(event, 'id'), body);
});
