import { DynamoStore } from '../stores/dynamo.mjs';

let cached = null;

/** One store instance per warm Lambda container. */
export function storeFromEnv() {
  if (!cached) cached = new DynamoStore({ tableName: process.env.TABLE_NAME });
  return cached;
}
