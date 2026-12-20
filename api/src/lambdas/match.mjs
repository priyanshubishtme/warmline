import { wrap, parseJson, queryParams } from '../core/http.mjs';
import { storeFromEnv } from '../core/store-factory.mjs';
import { matchRequest } from '../core/service.mjs';

export const handler = wrap(async (event) => {
  const body = parseJson(event.body) ?? {};
  const params = { ...queryParams(event), ...body };
  return matchRequest(storeFromEnv(), params);
});
