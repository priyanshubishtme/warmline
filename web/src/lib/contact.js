/**
 * Contact channels that are honest about what they do: each one opens the
 * person's own mail or messaging app with the message already written. Nothing
 * is sent from here, so nothing can silently fail.
 */
export function contactActions(contact, { subject = 'Warmline handover', body = '' } = {}) {
  const value = String(contact || '').trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const encoded = encodeURIComponent(body);

  const actions = [];
  if (isEmail) {
    actions.push({
      id: 'email',
      label: 'Email',
      href: `mailto:${value}?subject=${encodeURIComponent(subject)}&body=${encoded}`
    });
  }
  actions.push({ id: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/?text=${encoded}`, external: true });
  actions.push({ id: 'sms', label: 'Message', href: `sms:?&body=${encoded}` });
  return actions;
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function shareText(post, url) {
  const lead = post.kind === 'offer' ? 'Offering' : 'Looking for';
  return `${lead}: ${post.itemLabel} — ${post.description} (${post.zoneLabel}). On Warmline: ${url}`;
}

export function boardUrl() {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${window.location.pathname}#/board`;
}
