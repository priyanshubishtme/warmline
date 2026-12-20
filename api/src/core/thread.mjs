import { newId } from './ids.mjs';

export const MESSAGE_LIMIT = 600;
export const THREAD_LIMIT = 200;

/**
 * Who is reading the thread. There are no accounts, so identity is a token:
 * the owner token handed out at creation, or the claimer token handed out by
 * the claim. Anyone else gets nothing.
 */
export function viewerRole(post, token) {
  if (!post || !token) return null;
  if (post.ownerToken && token === post.ownerToken) return 'owner';
  if (post.claimerToken && token === post.claimerToken) return 'claimer';
  return null;
}

export function buildMessage(text, author, now = new Date()) {
  const body = String(text ?? '').trim().replace(/\s+/g, ' ');
  if (body.length < 1) return { ok: false, error: 'Write something first.' };
  if (body.length > MESSAGE_LIMIT) return { ok: false, error: `Keep it under ${MESSAGE_LIMIT} characters.` };
  return {
    ok: true,
    message: {
      id: newId('m'),
      author,
      text: body,
      at: now.toISOString()
    }
  };
}
