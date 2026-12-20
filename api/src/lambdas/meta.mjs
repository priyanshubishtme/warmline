import { wrap } from '../core/http.mjs';
import { meta } from '../core/service.mjs';

export const handler = wrap(async () => meta());
