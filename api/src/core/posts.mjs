import {
  ITEMS,
  ITEM_BY_ID,
  ZONE_BY_ID,
  TTL_HOURS,
  LIMITS,
  distanceKm,
  itemLabel,
  zoneLabel
} from './catalog.mjs';
import { newId, newToken } from './ids.mjs';

// A phone number pasted into the contact field is the one thing we refuse:
// the board is public, and a public number is a bad way to hand over a blanket.
export function looksLikePhoneNumber(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return false;
  const onlyPhoneChars = /^[+()\d\s.-]+$/.test(trimmed);
  const digits = (trimmed.match(/\d/g) || []).length;
  return onlyPhoneChars && digits >= 9;
}

export function timeAgo(iso, now = new Date()) {
  const seconds = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return `${days} d ago`;
}

export function hoursUntil(iso, now = new Date()) {
  return (new Date(iso).getTime() - now.getTime()) / 3_600_000;
}

export function isExpired(post, now = new Date()) {
  return new Date(post.expiresAt).getTime() <= now.getTime();
}

export function isLive(post, now = new Date()) {
  return post.status === 'open' && !isExpired(post, now);
}

/**
 * Validate a create-post payload and build the record to store.
 * Returns { ok: true, post } or { ok: false, errors: { field: message } }.
 */
export function buildPost(body, now = new Date()) {
  const errors = {};
  const raw = body && typeof body === 'object' ? body : {};

  const kind = raw.kind === 'offer' || raw.kind === 'request' ? raw.kind : null;
  if (!kind) errors.kind = 'Pick offer or request.';

  const item = ITEM_BY_ID.has(raw.item) ? raw.item : null;
  if (!item) errors.item = 'Pick an item from the list.';

  const zoneId = ZONE_BY_ID.has(raw.zoneId) ? raw.zoneId : null;
  if (!zoneId) errors.zoneId = 'Pick the nearest campus zone.';

  const customLocation = String(raw.customLocation ?? '').trim().replace(/\s+/g, ' ');
  if (raw.customLocation != null && (customLocation.length < 3 || customLocation.length > 60 ||
      /@|https?:|\d{7}|\broom\s*#?\d/i.test(customLocation) || looksLikePhoneNumber(customLocation))) {
    errors.customLocation = 'Enter a public landmark in 3–60 characters without contact details or a room number.';
  }

  const description = String(raw.description ?? '').trim().replace(/\s+/g, ' ');
  if (description.length < LIMITS.descriptionMin) {
    errors.description = `Add a bit more detail (at least ${LIMITS.descriptionMin} characters).`;
  } else if (description.length > LIMITS.descriptionMax) {
    errors.description = `Keep it under ${LIMITS.descriptionMax} characters.`;
  }

  const contact = kind === 'request' ? '' : String(raw.contact ?? '').trim();
  if (contact && contact.length < LIMITS.contactMin) {
    errors.contact = 'Add a way to reach you (chat handle or email).';
  } else if (contact.length > LIMITS.contactMax) {
    errors.contact = `Keep the contact under ${LIMITS.contactMax} characters.`;
  } else if (looksLikePhoneNumber(contact)) {
    errors.contact = 'Use a chat handle or email instead of a phone number. It is only shared after a claim.';
  }

  const displayName = String(raw.displayName ?? '').trim().replace(/\s+/g, ' ') || 'Anonymous';
  if (displayName.length > LIMITS.nameMax) errors.displayName = `Keep the name under ${LIMITS.nameMax} characters.`;

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const createdAt = new Date(now.getTime());
  const expiresAt = new Date(createdAt.getTime() + TTL_HOURS[kind] * 3_600_000);

  return {
    ok: true,
    post: {
      id: newId(),
      kind,
      item,
      description,
      zoneId,
      ...(customLocation && { customLocation }),
      contact,
      displayName,
      status: 'open',
      createdAt: createdAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      ownerToken: newToken()
    }
  };
}

/** What the public board sees: never the contact details. */
export function publicPost(post, now = new Date(), viewerZoneId = null) {
  const viewerZone = viewerZoneId ? ZONE_BY_ID.get(viewerZoneId) : null;
  const postZone = ZONE_BY_ID.get(post.zoneId);
  const out = {
    id: post.id,
    demo: post.id.startsWith('p_seed_'),
    kind: post.kind,
    item: post.item,
    itemLabel: itemLabel(post.item),
    category: ITEM_BY_ID.get(post.item)?.category ?? null,
    zoneId: post.zoneId,
    zoneLabel: post.customLocation ? post.customLocation + ' · near ' + zoneLabel(post.zoneId) : zoneLabel(post.zoneId),
    ...(post.customLocation && { customLocation: post.customLocation }),
    description: post.description,
    displayName: post.displayName,
    status: post.status,
    createdAt: post.createdAt,
    expiresAt: post.expiresAt,
    ageLabel: timeAgo(post.createdAt, now),
    expiresInHours: Math.round(hoursUntil(post.expiresAt, now) * 10) / 10
  };
  if (viewerZone && postZone) out.distanceKm = distanceKm(viewerZone, postZone);
  if (post.claimedBy) {
    out.claimedBy = { displayName: post.claimedBy.displayName, at: post.claimedBy.at };
  }
  return out;
}

/** The owner's own view of a post: contact details and who claimed it. */
export function ownerView(post) {
  return {
    ...publicPost(post, new Date(), null),
    contact: post.contact,
    claim: post.claimedBy
      ? { displayName: post.claimedBy.displayName, contact: post.claimedBy.contact, at: post.claimedBy.at }
      : null
  };
}

export function validateClaim(body) {
  const errors = {};
  const raw = body && typeof body === 'object' ? body : {};
  const displayName = String(raw.displayName ?? '').trim().replace(/\s+/g, ' ');
  if (displayName.length < LIMITS.nameMin) errors.displayName = 'Tell the poster who you are.';
  if (displayName.length > LIMITS.nameMax) errors.displayName = `Keep the name under ${LIMITS.nameMax} characters.`;
  const contact = String(raw.contact ?? '').trim();
  if (contact && contact.length < LIMITS.contactMin) errors.contact = 'Add a way for the poster to reach you.';
  else if (contact.length > LIMITS.contactMax) errors.contact = `Keep the contact under ${LIMITS.contactMax} characters.`;
  else if (looksLikePhoneNumber(contact)) errors.contact = 'Use a chat handle or email instead of a phone number.';
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { displayName, contact } };
}

export const ALL_ITEMS = ITEMS;
