import { wrap, pathParam } from '../core/http.mjs';
import { storeFromEnv } from '../core/store-factory.mjs';
import { resolvePost } from '../core/service.mjs';

export const handler = wrap(async (event) => resolvePost(storeFromEnv(), pathParam(event, 'id'), event.headers?.['x-warmline-token']));
