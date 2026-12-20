import { randomBytes } from 'node:crypto';

// Sortable, collision-resistant enough for a campus board: time prefix + random tail.
export function newId(prefix = 'p') {
  const time = Date.now().toString(36);
  const rand = randomBytes(5).toString('hex');
  return `${prefix}_${time}${rand}`;
}

export function newToken() {
  return randomBytes(18).toString('base64url');
}
