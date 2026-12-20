import { wrap, pathParam } from '../core/http.mjs';
import { storeFromEnv } from '../core/store-factory.mjs';
import { getOwnPost, getProfile } from '../core/service.mjs';

export const handler = wrap(async (event) => {
  const token = event.headers?.['x-warmline-token'];
  if (!pathParam(event, 'id')) return getProfile(storeFromEnv(), token);
  return getOwnPost(storeFromEnv(), pathParam(event, 'id'), token);
});
