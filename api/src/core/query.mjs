import { ITEM_BY_ID, ZONE_BY_ID, LIMITS, CATEGORY_LABELS, distanceKm, itemLabel, zoneLabel } from './catalog.mjs';
import { isLive, publicPost, timeAgo, hoursUntil } from './posts.mjs';

const SORTS = new Set(['newest', 'closest', 'ending', 'warmth']);

export function normalizeBoardQuery(params = {}) {
  const kind = params.kind === 'offer' || params.kind === 'request' ? params.kind : null;
  const item = ITEM_BY_ID.has(params.item) ? params.item : null;
  const zoneId = ZONE_BY_ID.has(params.zone) ? params.zone : null;
  let radiusKm = Number.parseFloat(params.radiusKm);
  if (!Number.isFinite(radiusKm)) radiusKm = LIMITS.radiusMaxKm;
  radiusKm = Math.min(Math.max(radiusKm, LIMITS.radiusMinKm), LIMITS.radiusMaxKm);
  const q = String(params.q ?? '').trim().toLowerCase().slice(0, 80);
  const sort = SORTS.has(params.sort) ? params.sort : 'newest';
  let limit = Number.parseInt(params.limit, 10);
  if (!Number.isFinite(limit) || limit <= 0) limit = LIMITS.boardLimit;
  limit = Math.min(limit, LIMITS.boardLimit);
  const landmark = String(params.landmark || '').trim().toLowerCase().slice(0, 60);
  return { kind, item, zoneId, radiusKm, q, sort, limit, landmark, customOnly: params.customOnly === '1' };
}

/**
 * Filter live posts down to what the board shows, then decorate each with
 * its distance from the viewer's zone.
 */
export function applyBoard(posts, filters, now = new Date()) {
  const viewerZone = filters.zoneId ? ZONE_BY_ID.get(filters.zoneId) : null;
  const viewerLabel = viewerZone ? viewerZone.label : null;

  const rows = [];
  for (const post of posts) {
    if (!isLive(post, now)) continue;
    if (filters.customOnly && !post.customLocation) continue;
    if (filters.landmark && !post.customLocation?.toLowerCase().includes(filters.landmark)) continue;
    if (filters.kind && post.kind !== filters.kind) continue;
    if (filters.item && post.item !== filters.item) continue;

    const postZone = ZONE_BY_ID.get(post.zoneId);
    const km = viewerZone && postZone ? distanceKm(viewerZone, postZone) : null;
    if (km !== null && km > filters.radiusKm) continue;

    if (filters.q) {
      const haystack = `${post.customLocation || ''} ${post.description} ${itemLabel(post.item)} ${zoneLabel(post.zoneId)} ${post.displayName}`.toLowerCase();
      const words = filters.q.split(/\s+/);
      if (!words.every(word => haystack.includes(word) ||
        (word.length > 3 && word.endsWith('s') && haystack.includes(word.slice(0, -1))))) continue;
    }
    rows.push(publicPost(post, now, filters.zoneId));
  }

  rows.sort(boardComparator(filters.sort || 'newest'));
  return { posts: rows.slice(0, filters.limit), viewerZone: viewerLabel, radiusKm: filters.radiusKm, sort: filters.sort || 'newest' };
}

/**
 * Board ordering. "warmth" is the one that needs explaining: on a cold night a
 * heater two zones away beats a jacket next door, so it ranks by how much the
 * item answers cold, then by distance.
 */
const COLD_PRIORITY = { heating: 3, bedding: 2, clothing: 1 };

export function boardComparator(sort) {
  if (sort === 'closest') {
    return (a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99) || new Date(b.createdAt) - new Date(a.createdAt);
  }
  if (sort === 'ending') {
    return (a, b) => a.expiresInHours - b.expiresInHours || new Date(b.createdAt) - new Date(a.createdAt);
  }
  if (sort === 'warmth') {
    return (a, b) =>
      (COLD_PRIORITY[b.category] ?? 0) - (COLD_PRIORITY[a.category] ?? 0) ||
      (a.distanceKm ?? 99) - (b.distanceKm ?? 99) ||
      new Date(b.createdAt) - new Date(a.createdAt);
  }
  return (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
}

/** Candidate items worth considering for a request: the exact item plus its category siblings. */
export function relatedItemIds(itemId) {
  const item = ITEM_BY_ID.get(itemId);
  if (!item) return [];
  const siblings = [];
  for (const other of ITEM_BY_ID.values()) {
    if (other.id !== itemId && other.category === item.category) siblings.push(other.id);
  }
  return [itemId, ...siblings];
}

/**
 * Rank open offers against a request. Every score component that moves the
 * number also emits a human-readable reason, so the UI never shows a rank
 * the user cannot explain.
 */
export function rankMatches(request, offers, now = new Date(), weather = null) {
  const reqZone = ZONE_BY_ID.get(request.zoneId);
  const reqItem = ITEM_BY_ID.get(request.item);
  const scored = [];

  for (const offer of offers) {
    if (offer.id === request.id) continue;
    if (offer.kind !== 'offer') continue;
    if (!isLive(offer, now)) continue;
    const offerItem = ITEM_BY_ID.get(offer.item);
    if (!offerItem || !reqItem) continue;
    if (offerItem.id !== reqItem.id && offerItem.category !== reqItem.category) continue;

    const offerZone = ZONE_BY_ID.get(offer.zoneId);
    const km = reqZone && offerZone ? distanceKm(reqZone, offerZone) : null;
    if (km !== null && km > LIMITS.radiusMaxKm) continue;

    const reasons = [];
    let score = 40;

    if (offerItem.id === reqItem.id) {
      score += 45;
      reasons.push({ type: 'item', label: 'Exact item', text: `Same item: ${offerItem.label}` });
    } else {
      score += 18;
      reasons.push({
        type: 'item',
        label: 'Same category',
        text: `Related: ${offerItem.label} (${CATEGORY_LABELS[offerItem.category] || offerItem.category})`
      });
    }

    const proximity = km === null ? 0 : Math.max(0, 22 - km * 9);
    score += proximity;
    reasons.push({
      type: 'distance',
      label: 'Distance',
      text:
        km === null
          ? 'Distance unknown'
          : km < 0.15
            ? `Same zone as ${zoneLabel(request.zoneId)}`
            : `${km.toFixed(1)} km from ${zoneLabel(request.zoneId)}`
    });

    const ageHours = Math.max(0, (now.getTime() - new Date(offer.createdAt).getTime()) / 3_600_000);
    const freshness = Math.max(0, 14 - ageHours * 0.35);
    score += freshness;
    reasons.push({ type: 'freshness', label: 'Fresh', text: `Posted ${timeAgo(offer.createdAt, now)}` });

    // Live conditions move the ranking: on a cold night the items that answer
    // cold earn a small, explained bonus. Nothing here fires on a mild day.
    const feels = weather?.apparentC;
    if (Number.isFinite(feels) && feels < 12) {
      const weight = offerItem.category === 'heating' ? 1 : offerItem.category === 'bedding' ? 0.9 : 0.45;
      const bonus = Math.round(Math.min(8, (12 - feels) * 0.5) * weight);
      if (bonus > 0) {
        score += bonus;
        reasons.push({
          type: 'weather',
          label: 'Cold tonight',
          text: `Feels like ${Math.round(feels)}°C now, so this answers the night`
        });
      }
    }

    const left = hoursUntil(offer.expiresAt, now);
    if (left < 12) {
      reasons.push({ type: 'expiry', label: 'Closing soon', text: `Expires in ${Math.max(1, Math.round(left))} h` });
    }

    scored.push({
      post: publicPost(offer, now, request.zoneId),
      score: Math.max(1, Math.min(99, Math.round(score))),
      distanceKm: km,
      reasons
    });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const da = a.distanceKm ?? 99;
    const db = b.distanceKm ?? 99;
    if (da !== db) return da - db;
    return new Date(b.post.createdAt) - new Date(a.post.createdAt);
  });

  return scored.slice(0, LIMITS.matchLimit);
}
