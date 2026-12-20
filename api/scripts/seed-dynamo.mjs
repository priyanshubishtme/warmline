/**
 * Seed the deployed DynamoDB table with the demo board.
 *
 *   TABLE_NAME=warmline-prod-posts node api/scripts/seed-dynamo.mjs
 *
 * Uses the same seed data as the local dev server, so what you demo locally is
 * what appears in the deployed environment.
 */
import { DynamoStore } from '../src/stores/dynamo.mjs';
import { seedPosts } from '../src/seed-data.mjs';

const tableName = process.env.TABLE_NAME;
if (!tableName) {
  console.error('Set TABLE_NAME (for example warmline-prod-posts) before seeding.');
  process.exit(1);
}

const store = new DynamoStore({ tableName });
const posts = seedPosts(new Date());

for (const post of posts) {
  try {
    await store.create(post);
  } catch (error) {
    if (error.name !== 'ConditionalCheckFailedException') throw error;
    console.log(`skipped existing ${post.id}`);
    continue;
  }
  console.log(`seeded ${post.id} (${post.kind} ${post.item})`);
}
console.log(`\n${posts.length} demo rows processed for ${tableName}`);
