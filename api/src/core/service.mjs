import { ITEMS, ZONES, LIMITS, TTL_HOURS, CATEGORY_LABELS } from './catalog.mjs';
import { buildPost, publicPost, ownerView, validateClaim, isLive } from './posts.mjs';
import { normalizeBoardQuery, applyBoard, rankMatches, relatedItemIds } from './query.mjs';
import { getLive } from './live.mjs';
import { viewerRole, buildMessage, THREAD_LIMIT } from './thread.mjs';
import { newToken } from './ids.mjs';

const json = (statusCode, body) => ({ statusCode, body: JSON.stringify(body) });

export async function createPost(store, body, now = new Date()) {
  const result = buildPost(body, now);
  if (!result.ok) return json(400, { error: 'validation_error', errors: result.errors });

  await store.create(result.post);
  const { ownerToken, ...rest } = result.post;
  return json(201, {
    post: publicPost(rest, now, rest.zoneId),
    ownerToken,
    ownerView: ownerView(rest)
  });
}

export async function listBoard(store, params, now = new Date()) {
  const filters = normalizeBoardQuery(params);
  const candidates = await store.listCandidates({ itemIds: filters.item ? [filters.item] : null });
  const { posts, viewerZone, radiusKm } = applyBoard(candidates, filters, now);
  const offers = posts.filter((p) => p.kind === 'offer').length;
  return json(200, {
    posts,
    count: posts.length,
    filters: { ...filters, radiusKm, viewerZone },
    stats: { offers, requests: posts.length - offers },
    serverTime: now.toISOString()
  });
}

export async function matchRequest(store, params, now = new Date()) {
  const requestId = params.requestId ? String(params.requestId) : null;
  let request = null;

  if (requestId) {
    request = await store.get(requestId);
    if (!request) return json(404, { error: 'not_found', message: 'That request is not on the board.' });
    if (request.kind !== 'request') return json(400, { error: 'not_a_request', message: 'Matching runs from a request.' });
    if (!isLive(request, now)) return json(410, { error: 'closed', message: 'This request has closed. Pick another request.' });
  } else {
    const item = params.item;
    const zoneId = params.zone;
    if (!ITEMS.some((i) => i.id === item) || !ZONES.some((z) => z.id === zoneId)) {
      return json(400, { error: 'bad_request', message: 'Send a request id, or an item and a zone.' });
    }
    request = { id: null, kind: 'request', item, zoneId, description: '', createdAt: now.toISOString() };
  }

  const itemIds = relatedItemIds(request.item);
  const candidates = await store.listCandidates({ itemIds });
  const live = await getLive().catch(() => null);
  const matches = rankMatches(request, candidates, now, live?.now ?? null);

  return json(200, {
    request: requestId ? publicPost(request, now, request.zoneId) : { item: request.item, zoneId: request.zoneId },
    matches,
    count: matches.length,
    candidatePool: candidates.filter((c) => c.kind === 'offer' && isLive(c, now)).length,
    weather: live ? { severity: live.severity, now: live.now, stale: live.stale } : null,
    serverTime: now.toISOString()
  });
}

export async function claimPost(store, id, body, now = new Date()) {
  if (!id) return json(400, { error: 'bad_request', message: 'Missing post id.' });
  const parsed = validateClaim(body);
  if (!parsed.ok) return json(400, { error: 'validation_error', errors: parsed.errors });

  const post = await store.get(id);
  if (!post) return json(404, { error: 'not_found', message: 'That post is gone.' });
  if (post.kind !== 'offer') return json(400, { error: 'not_an_offer', message: 'Only offers can be claimed.' });

  // The claimer gets their own token: it is how they can read and write the
  // thread afterwards, and it is the only proof that they were the claimer.
  const claimer = { ...parsed.value, token: newToken() };
  const result = await store.claim(id, claimer, now);
  if (!result.ok) {
    if (result.reason === 'not_found') return json(404, { error: 'not_found', message: 'That post is gone.' });
    if (result.reason === 'expired') return json(410, { error: 'expired', message: 'That offer has expired.' });
    return json(409, { error: 'already_claimed', message: 'Someone claimed this offer first.' });
  }

  // The only moment contact details are exchanged: both sides see each other's handle.
  return json(200, {
    ok: true,
    post: publicPost(result.post, now, null),
    claimerToken: claimer.token,
    handoff: {
      you: parsed.value,
      poster: { displayName: result.post.displayName, contact: result.post.contact },
      item: result.post.item,
      zone: result.post.zoneId,
      at: now.toISOString()
    }
  });
}

export async function resolvePost(store, id, token, now = new Date()) {
  if (!id) return json(400, { error: 'bad_request', message: 'Missing post id.' });
  const post = await store.get(id);
  if (!post) return json(404, { error: 'not_found', message: 'That request is gone.' });
  if (!token || token !== post.ownerToken) return json(403, { error: 'forbidden', message: 'Only the owner can close this request.' });
  if (post.kind !== 'request') return json(400, { error: 'not_a_request' });
  if (!isLive(post, now)) return json(409, { error: 'not_open', message: 'That request is already closed.' });
  const result = await store.resolve(id, now);
  if (!result.ok) {
    if (result.reason === 'not_found') return json(404, { error: 'not_found', message: 'That post is gone.' });
    return json(409, { error: 'not_open', message: 'That post is already closed.' });
  }
  return json(200, { ok: true, post: publicPost(result.post, now, null) });
}

/** Owner lookup: the token returned once at creation is the only key to contact details. */
export async function getOwnPost(store, id, token, now = new Date()) {
  const post = await store.get(id);
  if (!post) return json(404, { error: 'not_found', message: 'That post is gone.' });
  if (!token || token !== post.ownerToken) {
    return json(403, { error: 'forbidden', message: 'That link does not belong to this post.' });
  }
  return json(200, { post: ownerView(post) });
}

/** Live conditions for the campus, proxied so the browser never calls a third party directly. */
export async function liveConditions() {
  const live = await getLive();
  return json(200, live);
}

/**
 * The handover thread. Owner token or claimer token only, and only once the
 * offer has actually been claimed, so nobody can message a stranger's post.
 */
export async function listThread(store, id, token) {
  const post = await store.get(id);
  if (!post) return json(404, { error: 'not_found', message: 'That post is gone.' });
  const role = viewerRole(post, token);
  if (!role) return json(403, { error: 'forbidden', message: 'That link does not open this thread.' });

  const messages = post.claimedBy ? await store.listMessages(id) : [];
  return json(200, {
    role,
    claimed: Boolean(post.claimedBy),
    post: {
      id: post.id,
      item: post.item,
      itemLabel: publicPost(post).itemLabel,
      kind: post.kind,
      zoneLabel: publicPost(post).zoneLabel,
      poster: post.displayName,
      claimer: post.claimedBy?.displayName || null
    },
    messages: messages.slice(-THREAD_LIMIT)
  });
}

export async function postMessage(store, id, body, token, now = new Date()) {
  const post = await store.get(id);
  if (!post) return json(404, { error: 'not_found', message: 'That post is gone.' });
  const role = viewerRole(post, token);
  if (!role) return json(403, { error: 'forbidden', message: 'That link does not open this thread.' });
  if (!post.claimedBy) {
    return json(409, { error: 'not_claimed', message: 'The thread opens once the offer is claimed.' });
  }

  const parsed = buildMessage(body?.text, role, now);
  if (!parsed.ok) return json(400, { error: 'validation_error', message: parsed.error });

  await store.appendMessage(id, parsed.message, post.expiresAt);
  return json(201, { ok: true, message: parsed.message, role });
}

export function meta() {
  return json(200, {
    items: ITEMS,
    categories: CATEGORY_LABELS,
    zones: ZONES,
    ttlHours: TTL_HOURS,
    limits: LIMITS
  });
}
