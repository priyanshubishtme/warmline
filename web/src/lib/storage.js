const MINE_KEY = 'warmline.mine.v1';
const ZONE_KEY = 'warmline.zone.v1';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: the board still works, "Yours" just will not persist */
  }
}

export function readMine() {
  const rows = readJson(MINE_KEY, []);
  return Array.isArray(rows) ? rows : [];
}

export function addMine(entry) {
  const rows = readMine().filter((r) => r.id !== entry.id);
  rows.unshift(entry);
  writeJson(MINE_KEY, rows.slice(0, 40));
  return rows.slice(0, 40);
}

export function removeMine(id) {
  const rows = readMine().filter((r) => r.id !== id);
  writeJson(MINE_KEY, rows);
  return rows.slice(0, 40);
}

export function readZone() {
  try {
    return localStorage.getItem(ZONE_KEY) || null;
  } catch {
    return null;
  }
}

export function writeZone(zoneId) {
  try {
    localStorage.setItem(ZONE_KEY, zoneId);
  } catch {
    /* ignore */
  }
}

const PROFILE_KEY = 'warmline.profile.v1';
export function readProfile() {
  const existing = readJson(PROFILE_KEY, null);
  if (existing?.key) return existing;
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const key = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  return saveProfile({ key, name: '' });
}

export function saveProfile(profile) {
  writeJson(PROFILE_KEY, profile);
  return profile;
}

export function switchProfile(profile, entries) {
  localStorage.removeItem(MINE_KEY);
  localStorage.removeItem(PROFILE_KEY);
  if (profile) {
    saveProfile(profile);
    writeJson(MINE_KEY, entries);
  }
  window.location.reload();
}

export function mergeEntries(entries) {
  const rows = readMine();
  const ids = new Set(rows.map(row => row.id));
  const fresh = entries.filter(row => !ids.has(row.id));
  if (!fresh.length) return;
  const combined = [...fresh, ...rows].slice(0, 40);
  writeJson(MINE_KEY, combined);
  return combined;
}
