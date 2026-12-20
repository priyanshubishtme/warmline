import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { LocalStore } from '../src/stores/local.mjs';
import { createPost, claimPost, listThread, postMessage } from '../src/core/service.mjs';

const NOW = new Date('2026-12-19T10:00:00.000Z');

function freshStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'warmline-thread-'));
  return new LocalStore({ file: path.join(dir, 'db.json') });
}

async function anOffer(store) {
  const res = await createPost(
    store,
    {
      kind: 'offer',
      item: 'blanket',
      zoneId: 'hostel-a',
      description: 'Spare wool blanket, washed, single bed.',
      displayName: 'Rohit',
      contact: '@rohit.214'
    },
    NOW
  );
  return JSON.parse(res.body);
}

test('a claim mints its own token, separate from the owner token', async () => {
  const store = freshStore();
  const { post, ownerToken } = await anOffer(store);
  const res = await claimPost(store, post.id, { displayName: 'Ananya', contact: '@ananya.campus' }, NOW);
  const body = JSON.parse(res.body);

  assert.equal(res.statusCode, 200);
  assert.ok(body.claimerToken);
  assert.notEqual(body.claimerToken, ownerToken);
  assert.equal(body.handoff.poster.contact, '@rohit.214');

  const stored = await store.get(post.id);
  assert.equal(stored.claimerToken, body.claimerToken);
  assert.equal(stored.ownerToken, ownerToken);
});

test('the thread is closed to anyone without a token, and before a claim', async () => {
  const store = freshStore();
  const { post, ownerToken } = await anOffer(store);

  const anon = await listThread(store, post.id, null);
  assert.equal(anon.statusCode, 403);

  const wrong = await listThread(store, post.id, 'not-a-token');
  assert.equal(wrong.statusCode, 403);

  const early = await listThread(store, post.id, ownerToken);
  assert.equal(early.statusCode, 200);
  assert.equal(JSON.parse(early.body).claimed, false);
  assert.equal(JSON.parse(early.body).messages.length, 0);

  const earlyWrite = await postMessage(store, post.id, { text: 'hello' }, ownerToken, NOW);
  assert.equal(earlyWrite.statusCode, 409);
});

test('both sides write to the same thread and read it in order', async () => {
  const store = freshStore();
  const { post, ownerToken } = await anOffer(store);
  const claim = JSON.parse((await claimPost(store, post.id, { displayName: 'Ananya', contact: '@ananya.campus' }, NOW)).body);
  const claimerToken = claim.claimerToken;

  const first = await postMessage(store, post.id, { text: 'I can pick it up at 6 near the gate.' }, claimerToken, NOW);
  assert.equal(first.statusCode, 201);
  const second = await postMessage(
    store,
    post.id,
    { text: 'Works. Third floor, Hostel A, ask for Rohit.' },
    ownerToken,
    new Date(NOW.getTime() + 60_000)
  );
  assert.equal(second.statusCode, 201);

  const asOwner = JSON.parse((await listThread(store, post.id, ownerToken)).body);
  const asClaimer = JSON.parse((await listThread(store, post.id, claimerToken)).body);

  assert.equal(asOwner.role, 'owner');
  assert.equal(asClaimer.role, 'claimer');
  assert.equal(asOwner.messages.length, 2);
  assert.deepEqual(asOwner.messages.map((m) => m.author), ['claimer', 'owner']);
  assert.equal(asClaimer.messages[1].text, 'Works. Third floor, Hostel A, ask for Rohit.');
});

test('empty messages are refused', async () => {
  const store = freshStore();
  const { post } = await anOffer(store);
  const claim = JSON.parse((await claimPost(store, post.id, { displayName: 'Ananya', contact: '@ananya.campus' }, NOW)).body);
  const empty = await postMessage(store, post.id, { text: '   ' }, claim.claimerToken, NOW);
  assert.equal(empty.statusCode, 400);
});
