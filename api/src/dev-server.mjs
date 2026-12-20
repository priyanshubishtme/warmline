/**
 * Local dev server for the Warmline API.
 *
 * Runs the same core modules the Lambda handlers use, against a file-backed
 * store, so the front end can be developed and demoed without an AWS account.
 * The only difference in production is the store: DynamoDB instead of JSON.
 */
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LocalStore } from './stores/local.mjs';
import { seedPosts } from './seed-data.mjs';
import * as service from './core/service.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = process.env.DB_FILE || path.join(here, '..', 'data', 'db.json');
const PORT = Number(process.env.PORT || 4000);
process.env.CORS_ORIGIN ||= '*';

const store = new LocalStore({ file: DB_FILE });

function seedIfEmpty({ force = false } = {}) {
  const existing = fs.existsSync(DB_FILE) ? fs.readFileSync(DB_FILE, 'utf8').trim() : '';
  const empty = existing === '' || existing === '{"posts":[]}';
  if (!force && !empty) return;
  const posts = seedPosts(new Date());
  store.replaceAll(posts);
  console.log(`[seed] wrote ${posts.length} demo posts to ${DB_FILE}`);
}

if (process.argv.includes('--seed-only')) {
  seedIfEmpty({ force: true });
  process.exit(0);
}
seedIfEmpty();

const MAX_BODY = 64 * 1024;

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('body_too_large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function send(res, result) {
  res.writeHead(result.statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'access-control-allow-origin': process.env.CORS_ORIGIN,
    'access-control-allow-headers': 'content-type, x-warmline-token',
    'access-control-allow-methods': 'GET,POST,OPTIONS'
  });
  res.end(result.body);
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'access-control-allow-origin': process.env.CORS_ORIGIN,
      'access-control-allow-headers': 'content-type, x-warmline-token',
      'access-control-allow-methods': 'GET,POST,OPTIONS'
    });
    return res.end();
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname.replace(/^\/api/, '') || '/';
  const query = Object.fromEntries(url.searchParams.entries());

  try {
    const body = req.method === 'POST' ? await readBody(req) : '';

    if (pathname === '/health') return send(res, { statusCode: 200, body: JSON.stringify({ ok: true }) });
    if (pathname === '/meta' && req.method === 'GET') return send(res, service.meta());
    if (pathname === '/live' && req.method === 'GET') return send(res, await service.liveConditions());

    if (pathname === '/posts' && req.method === 'GET') return send(res, await service.listBoard(store, query));
    if (pathname === '/posts' && req.method === 'POST') {
      let parsed;
      try {
        parsed = JSON.parse(body || '{}');
      } catch {
        return send(res, { statusCode: 400, body: JSON.stringify({ error: 'bad_json', message: 'Send JSON.' }) });
      }
      return send(res, await service.createPost(store, parsed));
    }

    const threadMatch = pathname.match(/^\/posts\/([^/]+)\/messages$/);
    if (threadMatch) {
      if (req.method === 'GET') return send(res, await service.listThread(store, threadMatch[1], req.headers['x-warmline-token']));
      if (req.method === 'POST') {
        let parsed = {};
        try {
          parsed = JSON.parse(body || '{}');
        } catch {
          return send(res, { statusCode: 400, body: JSON.stringify({ error: 'bad_json', message: 'Send JSON.' }) });
        }
        return send(res, await service.postMessage(store, threadMatch[1], parsed, req.headers['x-warmline-token']));
      }
    }

    const claimMatch = pathname.match(/^\/posts\/([^/]+)\/claim$/);
    if (claimMatch && req.method === 'POST') {
      let parsed = {};
      try {
        parsed = JSON.parse(body || '{}');
      } catch {
        return send(res, { statusCode: 400, body: JSON.stringify({ error: 'bad_json', message: 'Send JSON.' }) });
      }
      return send(res, await service.claimPost(store, claimMatch[1], parsed));
    }

    const resolveMatch = pathname.match(/^\/posts\/([^/]+)\/resolve$/);
    if (resolveMatch && req.method === 'POST') return send(res, await service.resolvePost(store, resolveMatch[1], req.headers['x-warmline-token']));

    if (pathname === '/profile' && req.method === 'GET') {
      return send(res, await service.getProfile(store, req.headers['x-warmline-token']));
    }
    const oneMatch = pathname.match(/^\/posts\/([^/]+)$/);
    if (oneMatch && req.method === 'GET') return send(res, await service.getOwnPost(store, oneMatch[1], req.headers['x-warmline-token']));

    if (pathname === '/match' && (req.method === 'GET' || req.method === 'POST')) {
      let parsed = {};
      if (req.method === 'POST') {
        try {
          parsed = JSON.parse(body || '{}');
        } catch {
          parsed = {};
        }
      }
      return send(res, await service.matchRequest(store, { ...query, ...parsed }));
    }

    return send(res, { statusCode: 404, body: JSON.stringify({ error: 'not_found', message: 'No such route.' }) });
  } catch (err) {
    console.error('[dev-server]', err);
    return send(res, {
      statusCode: err.statusCode || 500,
      body: JSON.stringify({ error: 'internal_error', message: 'Something broke on our side. Try again.' })
    });
  }
});

server.listen(PORT, 'localhost', () => {
  console.log(`[dev] Warmline API on http://localhost:${PORT}/api`);
});
