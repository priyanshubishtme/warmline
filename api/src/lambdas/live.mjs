import { wrap } from '../core/http.mjs';
import { liveConditions } from '../core/service.mjs';

// Proxies Open-Meteo so the browser has one origin to talk to and the payload
// is cached in the warm container instead of on every page load.
export const handler = wrap(async () => liveConditions());
