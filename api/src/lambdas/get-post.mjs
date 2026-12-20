import { wrap, pathParam } from '../core/http.mjs';
import { storeFromEnv } from '../core/store-factory.mjs';
import { getOwnPost } from '../core/service.mjs';

export const handler = wrap(async (event) => {
  const token = event.headers?.['x-warmline-token'];
  return getOwnPost(storeFromEnv(), pathParam(event, 'id'), token);
});
