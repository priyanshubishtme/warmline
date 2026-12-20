import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { buildPost, isExpired, publicPost, looksLikePhoneNumber } from '../src/core/posts.mjs';
import { applyBoard, rankMatches, normalizeBoardQuery, relatedItemIds, boardComparator } from '../src/core/query.mjs';
import { LocalStore } from '../src/stores/local.mjs';
import { seedPosts } from '../src/seed-data.mjs';

const NOW = new Date('2026-12-19T10:00:00.000Z');

function freshStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'warmline-'));
  return new LocalStore({ file: path.join(dir, 'db.json') });
}

test('rejects a phone number in the contact field', () => {
  const result = buildPost(
    { kind: 'offer', item: 'blanket', zoneId: 'hostel-a', description: 'spare quilt, washed', contact: '98765 43210' },
    NOW
  );
  assert.equal(result.ok, false);
  assert.match(result.errors.contact, /phone number/i);
  assert.equal(looksLikePhoneNumber('@rohit.214'), false);
  assert.equal(looksLikePhoneNumber('rohit@campus.chat'), false);
});

test('rejects unknown items and zones', () => {
  const result = buildPost(
    { kind: 'offer', item: 'laptop', zoneId: 'moon', description: 'spare quilt, washed', contact: '@rohit' },
    NOW
  );
  assert.equal(result.ok, false);
  assert.ok(result.errors.item);
  assert.ok(result.errors.zoneId);
});

test('expiry window depends on the kind of post', () => {
  const offer = buildPost(
    { kind: 'offer', item: 'blanket', zoneId: 'hostel-a', description: 'spare quilt, washed', contact: '@rohit' },
    NOW
  ).post;
  const request = buildPost(
    { kind: 'request', item: 'blanket', zoneId: 'hostel-a', description: 'need a warm blanket', contact: '@rohit' },
    NOW
  ).post;
  assert.equal(new Date(offer.expiresAt).getTime() - NOW.getTime(), 72 * 3600 * 1000);
  assert.equal(new Date(request.expiresAt).getTime() - NOW.getTime(), 48 * 3600 * 1000);
  assert.equal(isExpired(offer, new Date('2026-12-22T10:00:01.000Z')), true);
});

test('the public board payload never carries contact details', () => {
  const post = buildPost(
    { kind: 'offer', item: 'blanket', zoneId: 'hostel-a', description: 'spare quilt, washed', contact: 'rohit@campus.chat' },
    NOW
  ).post;
  const shape = JSON.stringify(publicPost(post, NOW, 'hostel-a'));
  assert.equal(shape.includes('rohit@campus.chat'), false);
  assert.equal(shape.includes(post.ownerToken), false);
});

test('expired and claimed posts are filtered out of the board', async () => {
  const store = freshStore();
  await store.replaceAll(seedPosts(NOW));
  const all = await store.listCandidates({});
  const { posts } = applyBoard(all, normalizeBoardQuery({ zone: 'library', radiusKm: 3.5 }), NOW);
  const ids = posts.map((p) => p.id);
  assert.equal(ids.includes('p_seed_expired'), false);
  assert.equal(ids.includes('p_seed_claimed'), false);
});

test('the distance filter drops posts outside the radius', async () => {
  const store = freshStore();
  await store.replaceAll(seedPosts(NOW));
  const all = await store.listCandidates({});
  const near = applyBoard(all, normalizeBoardQuery({ zone: 'library', radiusKm: 0.5 }), NOW).posts;
  assert.ok(near.length > 0);
  assert.ok(near.every((p) => p.distanceKm <= 0.5));
});

test('matching ranks the exact item first and explains every score', async () => {
  const store = freshStore();
  await store.replaceAll(seedPosts(NOW));
  const request = (await store.listCandidates({})).find((p) => p.id === 'p_seed_blanket_req2');
  const candidates = await store.listCandidates({ itemIds: relatedItemIds('blanket') });
  const matches = rankMatches(request, candidates, NOW);
  assert.ok(matches.length > 0);
  assert.equal(matches[0].post.item, 'blanket');
  assert.ok(matches[0].reasons.some((r) => r.type === 'item'));
  assert.ok(matches.every((m) => m.reasons.length >= 3));
  const scores = matches.map((m) => m.score);
  assert.deepEqual(scores, [...scores].sort((a, b) => b - a));
});

test('matching only ever returns offers', async () => {
  const store = freshStore();
  await store.replaceAll(seedPosts(NOW));
  const request = (await store.listCandidates({})).find((p) => p.id === 'p_seed_thermals_req');
  const candidates = await store.listCandidates({ itemIds: relatedItemIds('thermals') });
  const matches = rankMatches(request, candidates, NOW);
  assert.ok(matches.every((m) => m.post.kind === 'offer'));
});

test('an offer can only be claimed once', async () => {
  const store = freshStore();
  await store.replaceAll(seedPosts(NOW));
  const first = await store.claim('p_seed_blanket_offer', { displayName: 'Aditya', contact: 'aditya@campus.chat' }, NOW);
  assert.equal(first.ok, true);
  const second = await store.claim('p_seed_blanket_offer', { displayName: 'Bina', contact: 'bina@campus.chat' }, NOW);
  assert.equal(second.ok, false);
  assert.equal(second.reason, 'already_claimed');
});

test('a claimed offer leaves the board', async () => {
  const store = freshStore();
  await store.replaceAll(seedPosts(NOW));
  await store.claim('p_seed_blanket_offer', { displayName: 'Aditya', contact: 'aditya@campus.chat' }, NOW);
  const all = await store.listCandidates({});
  const { posts } = applyBoard(all, normalizeBoardQuery({ zone: 'library' }), NOW);
  assert.equal(posts.some((p) => p.id === 'p_seed_blanket_offer'), false);
});

test('a resolved request leaves the board', async () => {
  const store = freshStore();
  await store.replaceAll(seedPosts(NOW));
  const result = await store.resolve('p_seed_thermals_req', NOW);
  assert.equal(result.ok, true);
  const all = await store.listCandidates({});
  const { posts } = applyBoard(all, normalizeBoardQuery({ zone: 'library' }), NOW);
  assert.equal(posts.some((p) => p.id === 'p_seed_thermals_req'), false);
});

test('board sorts: closest, ending soon, warmest first', () => {
  const rows = [
    { id: 'a', category: 'clothing', distanceKm: 0.2, expiresInHours: 40, createdAt: '2026-12-19T08:00:00.000Z' },
    { id: 'b', category: 'heating', distanceKm: 2.1, expiresInHours: 4, createdAt: '2026-12-19T09:00:00.000Z' },
    { id: 'c', category: 'bedding', distanceKm: 1.0, expiresInHours: 20, createdAt: '2026-12-19T07:00:00.000Z' }
  ];
  assert.deepEqual([...rows].sort(boardComparator('closest')).map((r) => r.id), ['a', 'c', 'b']);
  assert.deepEqual([...rows].sort(boardComparator('ending')).map((r) => r.id), ['b', 'c', 'a']);
  assert.deepEqual([...rows].sort(boardComparator('warmth')).map((r) => r.id), ['b', 'c', 'a']);
  assert.equal(normalizeBoardQuery({ sort: 'nonsense' }).sort, 'newest');
  assert.equal(normalizeBoardQuery({ sort: 'warmth' }).sort, 'warmth');
});

test('a cold night lifts bedding more than clothing, and says why', () => {
  const base = {
    kind: 'offer',
    zoneId: 'hostel-g',
    status: 'open',
    displayName: 'A',
    contact: '@a',
    createdAt: '2026-12-18T14:00:00.000Z',
    expiresAt: '2026-12-22T09:00:00.000Z'
  };
  const blanketOffer = { ...base, id: 'o1', item: 'blanket', description: 'spare quilt' };
  const jacketOffer = { ...base, id: 'o2', item: 'jacket', description: 'spare jacket' };
  const req = (item) => ({ id: `req-${item}`, kind: 'request', item, zoneId: 'hostel-b', createdAt: NOW.toISOString() });

  const at = (apparentC, request, offer) => rankMatches(request, [offer], new Date(NOW), { apparentC })[0];

  const warmBlanket = at(19, req('blanket'), blanketOffer);
  const coldBlanket = at(3, req('blanket'), blanketOffer);
  const warmJacket = at(19, req('jacket'), jacketOffer);
  const coldJacket = at(3, req('jacket'), jacketOffer);

  assert.ok(!warmBlanket.reasons.some((r) => r.type === 'weather'));
  assert.ok(coldBlanket.reasons.some((r) => r.type === 'weather'));
  assert.ok(coldBlanket.score > warmBlanket.score);
  assert.ok(
    coldBlanket.score - warmBlanket.score > coldJacket.score - warmJacket.score,
    'bedding earns a bigger cold bonus than clothing'
  );
});

test('custom landmarks are public, searchable and anchored to a known zone', () => {
  const input = { kind: 'offer', item: 'blanket', description: 'Clean spare quilt', zoneId: 'library' };
  for (const customLocation of ['', 'Room 123', 'me@example.com', 'a'.repeat(61)]) {
    assert.ok(buildPost({ ...input, customLocation }, NOW).errors.customLocation);
  }
  const { post } = buildPost({ ...input, customLocation: ' North   reading hall ' }, NOW);
  const plain = buildPost(input, NOW).post;
  for (const query of [{ customOnly: '1' }, { landmark: 'READING' }, { q: 'north blankets' }]) {
    const { posts } = applyBoard([post, plain], normalizeBoardQuery({ ...query, zone: 'library' }), NOW);
    assert.equal(posts.length, 1);
    assert.equal(posts[0].zoneLabel, 'North reading hall · near Central Library');
    assert.equal(posts[0].distanceKm, 0);
  }
  assert.equal(rankMatches({ ...plain, kind: 'request' }, [post], NOW)[0].post.customLocation, 'North reading hall');
});
