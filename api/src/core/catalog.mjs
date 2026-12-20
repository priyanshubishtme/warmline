// Single source of truth for what the board knows about items and places.
// Shared by every Lambda handler and by the local dev server.

export const ITEMS = [
  { id: 'blanket', label: 'Blanket', category: 'bedding' },
  { id: 'hot-water-bag', label: 'Hot water bag', category: 'bedding' },
  { id: 'room-heater', label: 'Room heater', category: 'heating' },
  { id: 'jacket', label: 'Jacket', category: 'clothing' },
  { id: 'thermals', label: 'Thermals', category: 'clothing' },
  { id: 'gloves', label: 'Gloves', category: 'clothing' },
  { id: 'socks', label: 'Wool socks', category: 'clothing' }
];

export const CATEGORY_LABELS = {
  bedding: 'Bedding',
  heating: 'Heating',
  clothing: 'Clothing'
};

export const ITEM_BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

// Coarse campus zones with rough offsets in km from the central library.
// Posts never carry a precise address, only one of these zones.
export const ZONES = [
  { id: 'library', label: 'Central Library', x: 0, y: 0 },
  { id: 'academic', label: 'Academic Block C', x: 0.4, y: -0.3 },
  { id: 'canteen', label: 'Canteen Block', x: 0.3, y: 0.5 },
  { id: 'hostel-a', label: 'Boys Hostel A', x: -0.9, y: 0.6 },
  { id: 'hostel-b', label: 'Boys Hostel B', x: -1.2, y: 1.1 },
  { id: 'hostel-g', label: 'Girls Hostel', x: 1.1, y: 0.9 },
  { id: 'main-gate', label: 'Main Gate', x: -1.6, y: -0.8 },
  { id: 'ground', label: 'Sports Ground', x: 1.7, y: -1.0 }
];

export const ZONE_BY_ID = new Map(ZONES.map((z) => [z.id, z]));

// How long a post stays on the board before it ages out.
export const TTL_HOURS = { offer: 72, request: 48 };

export const LIMITS = {
  descriptionMin: 12,
  descriptionMax: 280,
  contactMin: 3,
  contactMax: 80,
  nameMin: 2,
  nameMax: 40,
  radiusMinKm: 0.2,
  radiusMaxKm: 3.5,
  boardLimit: 120,
  matchLimit: 8
};

export function distanceKm(a, b) {
  if (!a || !b) return 0;
  const d = Math.hypot(a.x - b.x, a.y - b.y);
  return Math.round(d * 10) / 10;
}

export function itemLabel(id) {
  return ITEM_BY_ID.get(id)?.label ?? id;
}

export function zoneLabel(id) {
  return ZONE_BY_ID.get(id)?.label ?? id;
}
