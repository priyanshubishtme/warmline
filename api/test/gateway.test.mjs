import test from 'node:test';
import assert from 'node:assert/strict';
import dynalite from 'dynalite';
import { DynamoDBClient, CreateTableCommand } from '@aws-sdk/client-dynamodb';
import { once } from 'node:events';

test('HTTP API events through Lambda and the DynamoDB adapter', async t => {
  const server = dynalite({ createTableMs: 0 });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  Object.assign(process.env, {
    AWS_ENDPOINT_URL_DYNAMODB: 'http://127.0.0.1:' + server.address().port,
    AWS_REGION: 'us-east-1', AWS_ACCESS_KEY_ID: 'local', AWS_SECRET_ACCESS_KEY: 'local',
    TABLE_NAME: 'warmline-test'
  });
  const client = new DynamoDBClient({ endpoint: process.env.AWS_ENDPOINT_URL_DYNAMODB });
  t.after(() => client.destroy());
  const keys = prefix => [
    { AttributeName: prefix + 'pk', KeyType: 'HASH' },
    { AttributeName: prefix + 'sk', KeyType: 'RANGE' }
  ];
  const throughput = { ReadCapacityUnits: 5, WriteCapacityUnits: 5 };
  await client.send(new CreateTableCommand({
    TableName: process.env.TABLE_NAME, KeySchema: keys(''),
    AttributeDefinitions: ['pk','sk','gsi1pk','gsi1sk'].map(AttributeName => ({ AttributeName, AttributeType: 'S' })),
    ProvisionedThroughput: throughput,
    GlobalSecondaryIndexes: [{ IndexName: 'gsi1', KeySchema: keys('gsi1'),
      Projection: { ProjectionType: 'ALL' }, ProvisionedThroughput: throughput }]
  }));
  await new Promise(resolve => setTimeout(resolve, 50));
  async function call(name, id, body, token) {
    const { handler } = await import('../src/lambdas/' + name + '.mjs');
    const res = await handler({
      pathParameters: { id }, body: JSON.stringify(body),
      requestContext: { http: { method: body ? 'POST' : 'GET' } },
      headers: { 'x-warmline-token': token }
    });
    return { status: res.statusCode, ...JSON.parse(res.body) };
  }
  const sample = { item: 'blanket', zoneId: 'library', description: 'Single wool blanket', displayName: 'Dev', contact: '@dev' };
  const offer = await call('create-post', null, { ...sample, kind: 'offer' });
  const request = await call('create-post', null, { ...sample, kind: 'request' });
  assert.equal(offer.status, 201);
  assert.equal(request.status, 201);
  const id = offer.post.id;
  await t.test('public list redacts private fields and owner reads require a key', async () => {
    const board = await call('list-posts');
    assert.equal(board.count, 2);
    assert.doesNotMatch(JSON.stringify(board), /ownerToken|contact|@dev/);
    assert.equal((await call('get-post', id)).status, 403);
    assert.equal((await call('get-post', id, null, offer.ownerToken)).post.contact, '@dev');
  });
  await t.test('only the owner can resolve an open request', async () => {
    const rid = request.post.id;
    for (const token of [undefined, offer.ownerToken]) {
      assert.equal((await call('resolve', rid, {}, token)).status, 403);
    }
    assert.equal((await call('resolve', id, {}, offer.ownerToken)).status, 400);
    assert.equal((await call('resolve', rid, {}, request.ownerToken)).status, 200);
    assert.equal((await call('resolve', rid, {}, request.ownerToken)).status, 409);
    assert.equal((await call('match', null, { requestId: rid })).status, 410);
    assert.equal((await call('list-posts')).count, 1);
  });
  await t.test('one concurrent claim wins and both participants can chat', async () => {
    const results = await Promise.all([1, 2].map(() => call('claim', id, sample)));
    assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
    const winner = results.find(r => r.status === 200);
    assert.equal((await call('list-posts')).count, 0);
    assert.equal((await call('messages', id, { text: 'Hi' }, request.ownerToken)).status, 403);
    assert.equal((await call('messages', id, { text: 'At the library?' }, winner.claimerToken)).status, 201);
    const thread = await call('messages', id, null, offer.ownerToken);
    assert.equal(thread.messages[0].text, 'At the library?');
    assert.equal(thread.messages[0].ttl, undefined);
  });
  await t.test('separate profiles restore their own roles and can finish a pickup without handles', async () => {
    const giver = '1'.repeat(48);
    const guest = '2'.repeat(48);
    const data = await call('create-post', null, { ...sample, kind: 'offer', contact: '', profileKey: giver });
    assert.equal(data.synced, true);
    const item = data.post.id;
    assert.equal((await call('claim', item, { displayName: 'Dev', profileKey: giver })).status, 403);
    const claim = await call('claim', item, { displayName: 'Dev', profileKey: guest });
    assert.equal(claim.synced, true);
    const recover = key => call('get-post', null, undefined, key);
    assert.equal((await recover('wrong')).status, 403);
    assert.deepEqual((await recover('3'.repeat(48))).entries, []);
    assert.equal((await recover(giver)).entries[0].token, data.ownerToken);
    assert.equal((await recover(guest)).entries[0].token, claim.claimerToken);
    assert.equal((await call('get-post', item, null, claim.claimerToken)).post.claim.displayName, 'Dev');
    assert.equal((await call('resolve', item, {}, guest)).status, 403);
    assert.equal((await call('resolve', item, {}, claim.claimerToken)).completed, true);
    assert.equal((await call('messages', item, null, data.ownerToken)).completed, true);
    assert.equal((await call('messages', item, {text:'late'}, data.ownerToken)).status, 409);
  });
  await t.test('expired offers cannot be claimed before TTL cleanup', async () => {
    const { storeFromEnv } = await import('../src/core/store-factory.mjs');
    await storeFromEnv().create({ ...sample, id: 'expired', status: 'open', kind: 'offer', expiresAt: new Date(0).toISOString() });
    assert.equal((await call('claim', 'expired', sample)).status, 410);
  });
});
