export function itemPhrase(post) {
  const name = post.itemLabel.toLowerCase();
  return ['gloves', 'thermals', 'socks'].includes(post.item) ? name : 'a ' + name;
}

export function distanceLabel(km) {
  if (km === null || km === undefined) return null;
  if (km < 0.15) return 'Same zone';
  return `${km.toFixed(1)} km`;
}

export function timeAgo(iso, now = Date.now()) {
  const seconds = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}

export function expiryLabel(hours) {
  if (hours === null || hours === undefined) return null;
  if (hours <= 0) return 'expired';
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min left`;
  if (hours < 24) return `${Math.round(hours)} h left`;
  return `${Math.round(hours / 24)} d left`;
}

export function pluralize(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

export function looksLikePhoneNumber(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return false;
  const onlyPhoneChars = /^[+()\d\s.-]+$/.test(trimmed);
  const digits = (trimmed.match(/\d/g) || []).length;
  return onlyPhoneChars && digits >= 9;
}
