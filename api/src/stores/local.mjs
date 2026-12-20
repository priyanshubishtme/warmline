import fs from 'node:fs';
import path from 'node:path';

/**
 * File-backed store used by the local dev server.
 * It implements the same interface as the DynamoDB store, so the handlers and
 * the ranking logic are exercised exactly the same way locally and on AWS.
 */
export class LocalStore {
  constructor({ file }) {
    this.file = file;
    this.posts = new Map();
    this.messages = [];
    this.load();
  }

  load() {
    if (!fs.existsSync(this.file)) return;
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      for (const post of raw.posts || []) this.posts.set(post.id, post);
      this.messages = Array.isArray(raw.messages) ? raw.messages : [];
    } catch (err) {
      console.error('[store] could not read db file, starting empty:', err.message);
    }
  }

  persist() {
    const dir = path.dirname(this.file);
    fs.mkdirSync(dir, { recursive: true });
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ posts: [...this.posts.values()], messages: this.messages }, null, 2));
    fs.renameSync(tmp, this.file);
  }

  async get(id) {
    return this.posts.get(id) ?? null;
  }

  async create(post) {
    this.posts.set(post.id, post);
    this.persist();
    return post;
  }

  // Mirrors the DynamoDB GSI query: open posts for these items, newest first.
  async listCandidates({ itemIds = null } = {}) {
    const out = [];
    for (const post of this.posts.values()) {
      if (post.status !== 'open') continue;
      if (itemIds && !itemIds.includes(post.item)) continue;
      out.push(post);
    }
    out.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return out;
  }

  // The thread for one post. Same shape as the DynamoDB partition query.
  async appendMessage(postId, message) {
    this.messages.push({ postId, ...message });
    this.persist();
    return message;
  }

  async listMessages(postId) {
    return this.messages
      .filter((m) => m.postId === postId)
      .sort((a, b) => new Date(a.at) - new Date(b.at))
      .map(({ postId, ...rest }) => rest);
  }

  async claim(id, claimer, now = new Date()) {
    const post = this.posts.get(id);
    if (!post) return { ok: false, reason: 'not_found' };
    if (post.status === 'claimed' || post.claimedBy) return { ok: false, reason: 'already_claimed', post };
    if (post.status !== 'open') return { ok: false, reason: 'not_open', post };
    if (new Date(post.expiresAt).getTime() <= now.getTime()) return { ok: false, reason: 'expired', post };

    post.status = 'claimed';
    post.claimerToken = claimer.token;
    post.claimedBy = { displayName: claimer.displayName, contact: claimer.contact, at: now.toISOString() };
    this.posts.set(id, post);
    this.persist();
    return { ok: true, post };
  }

  async resolve(id, now = new Date()) {
    const post = this.posts.get(id);
    if (!post) return { ok: false, reason: 'not_found' };
    if (post.status !== 'open') return { ok: false, reason: 'not_open', post };
    post.status = 'resolved';
    post.resolvedAt = now.toISOString();
    this.posts.set(id, post);
    this.persist();
    return { ok: true, post };
  }

  async replaceAll(posts) {
    this.posts = new Map(posts.map((p) => [p.id, p]));
    this.messages = [];
    this.persist();
  }
}
