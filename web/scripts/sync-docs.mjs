/**
 * Copies the repo's Markdown docs into the built site, so the footer links open
 * the same files a judge reads on GitHub. One source, no duplicates.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const out = path.resolve(here, '..', 'public', 'docs');

const FILES = ['README.md', 'DEMO.md', 'SUBMISSION.md', 'CREDITS.md', 'docs/DEPLOY-AWS.md', 'docs/ARCHITECTURE.md'];

fs.mkdirSync(out, { recursive: true });
let copied = 0;
for (const file of FILES) {
  const from = path.join(root, file);
  const markdown = fs.readFileSync(from, 'utf8').replaceAll('](docs/', '](');
  fs.writeFileSync(path.join(out, path.basename(file)), markdown);
  copied += 1;
}
for (const file of fs.readdirSync(path.join(root, 'docs'))) {
  if (file.endsWith('.jpg')) fs.copyFileSync(path.join(root, 'docs', file), path.join(out, file));
}
console.log(`[docs] ${copied} files copied to public/docs`);
