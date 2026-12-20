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
  return rows;
}

export function removeMine(id) {
  const rows = readMine().filter((r) => r.id !== id);
  writeJson(MINE_KEY, rows);
  return rows;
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
