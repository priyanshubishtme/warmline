import { wrap, queryParams } from '../core/http.mjs';
import { storeFromEnv } from '../core/store-factory.mjs';
import { listBoard } from '../core/service.mjs';

export const handler = wrap(async (event) => listBoard(storeFromEnv(), queryParams(event)));
