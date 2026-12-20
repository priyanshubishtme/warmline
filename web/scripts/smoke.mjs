import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { once } from 'node:events';

const dir = await mkdtemp(join(tmpdir(), 'warmline-'));
const api = spawn(process.execPath, ['../api/src/dev-server.mjs'], {
  env: { ...process.env, PORT: '4401', DB_FILE: join(dir, 'test.json') },
  stdio: ['ignore', 'pipe', 'inherit']
});
let browser, vite;
const errors = [];
const button = (p, name) => p.getByRole('button', { name, exact: true });
async function capture(page, name) {
  if (!process.env.SCREENSHOTS) return;
  if (process.env.SCREENSHOTS === 'matches' && !['matches', 'scoring', 'guide'].includes(name)) return;
  await page.waitForTimeout(800);
  await page.screenshot({ path: '../docs/' + name + '.jpg', quality: 92 });
}
async function create(page, kind) {
  await button(page, 'New post').click();
  if (kind === 'request') await page.getByText('I need', { exact: true }).click();
  if (kind === 'offer') await capture(page, 'post');
  await button(page, 'Continue').click();
  await page.getByLabel('Location', { exact: true }).selectOption('other');
  await page.getByLabel('Public landmark', { exact: true }).fill('North reading hall');
  if (kind === 'offer') await capture(page, 'location');
  await page.locator('#post-form textarea').fill(kind === 'offer' ? 'Washed blue blanket for pickup at the library.' : 'Looking for a blanket for the weekend.');
  await page.getByPlaceholder('Rohit', { exact: true }).fill(kind === 'offer' ? 'Asha' : 'Dev');
  if (kind === 'offer') await page.getByPlaceholder('@rohit.campus').fill('@campus.demo');
  await button(page, 'Post ' + kind).click();
  await button(page, 'Done').waitFor();
  if (kind === 'request') {
    assert.match(await page.getByRole('dialog', { name: 'Your request is live' }).innerText(), /#\/r\/p_/);
    await capture(page, 'share');
  }
  await button(page, 'Done').click();
}
try {
  await once(api.stdout, 'data');
  process.env.API_TARGET = 'http://localhost:4401';
  process.env.VITE_API_BASE = '/api';
  vite = await createServer({ server: { port: 5411 } });
  await vite.listen();
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' });
  const open = async () => {
    const page = await browser.newPage({ viewport: { width: 1360, height: 900 }, colorScheme: 'light' });
    page.setDefaultTimeout(10000);
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://localhost:5411');
    await page.getByText('13 in view').waitFor();
    return page;
  };
  const owner = await open();
  await owner.waitForTimeout(1200);
  await capture(owner, 'board-light');
  await button(owner, 'Switch to dark mode').click();
  await capture(owner, 'dark');
  await button(owner, 'Switch to light mode').click();
  for (const width of [320, 390, 768, 1024, 1360]) {
    await owner.setViewportSize({ width, height: 900 });
    await owner.waitForTimeout(350);
    assert.equal(await owner.evaluate(() => document.documentElement.scrollWidth), width);
    if (width === 390) await capture(owner, 'mobile');
  }
  await owner.getByText('How Warmline works').scrollIntoViewIfNeeded();
  await owner.locator('[aria-labelledby="how-title"]').evaluate(el => el.scrollIntoView({block: 'center', behavior: 'instant'}));
  await capture(owner, 'guide');
  await owner.locator('header').getByText('Board', { exact: true }).first().click();
  await owner.waitForTimeout(700);
  await capture(owner, 'filters');
  const posts = owner.locator('#board article');
  assert.equal(await posts.count(), 13);
  for (const [label, count, kind] of [['Offers', 7, 'offer'], ['Requests', 6, 'request']]) {
    await owner.getByRole('tab', { name: label, exact: true }).click();
    await owner.getByText(count + ' in view', { exact: true }).waitFor();
    assert.equal(await posts.count(), count);
    assert.equal(await owner.locator('#board article[data-kind=' + kind + ']').count(), count);
  }
  await owner.getByRole('tab', { name: 'Everything' }).click();
  await owner.getByText('13 in view').waitFor();
  await button(owner, 'Blanket').click();
  await owner.getByText('3 in view', { exact: true }).waitFor();
  await button(owner, 'Reset').waitFor();
  await button(owner, 'All items').click();
  await owner.getByText('13 in view').waitFor();
  await create(owner, 'offer');
  console.log('Responsive layouts, filters and posting passed');
  const guest = await browser.newPage();
  guest.setDefaultTimeout(10000);
  guest.on('pageerror', e => errors.push(e.message));
  await guest.goto('http://localhost:5411');
  await guest.getByText('14 in view').waitFor();
  const picker = guest.locator('#matches');
  await picker.getByText('Which request would you like to explore?').waitFor();
  assert.equal(await picker.locator('[aria-pressed=true]').count(), 0);
  await picker.getByRole('button', { name: /Demo/ }).first().click();
  await picker.locator('summary').waitFor();
  assert.equal(await picker.getByText('Demo request', { exact: true }).count(), 0);
  await guest.goto('http://localhost:5411/#/matches');
  await picker.getByText('Which request would you like to explore?').waitFor();
  await guest.getByLabel('Your zone').selectOption('other');
  await guest.getByLabel('Filter by landmark').fill('north reading');
  await guest.getByText('1 in view', { exact: true }).waitFor();
  await guest.getByRole('button', { name: 'Reset', exact: true }).click();
  await create(guest, 'request');
  await guest.locator('#board').getByText('Find a match').first().click();
  await guest.locator('#matches').getByText(/Washed blue blanket/).first().waitFor();
  await guest.getByText('Request is live. Open Matches to see who can help.').waitFor({ state: 'hidden' });
  await capture(guest, 'matches');
  await guest.getByText('How is the match score calculated?').click();
  await guest.getByText(/A new offer earns/).waitFor();
  await guest.getByText('Example · 82 points').waitFor();
  await guest.locator('#matches details').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await capture(guest, 'scoring');
  await guest.setViewportSize({ width: 320, height: 800 });
  assert.equal(await guest.evaluate(() => document.documentElement.scrollWidth), 320);
  await guest.setViewportSize({ width: 1280, height: 720 });
  await guest.getByText('How is the match score calculated?').click();
  const link = guest.url().replace('#/matches/', '#/r/');
  await guest.goto(link);
  await guest.reload();
  await guest.locator('#matches').getByText(/Washed blue blanket/).first().waitFor();
  await guest.locator('#matches').getByRole('button', { name: 'Claim' }).first().click();
  await guest.getByPlaceholder('Ananya', { exact: true }).fill('Dev');
  assert.equal(await guest.getByPlaceholder('Ananya', { exact: true }).inputValue(), 'Dev');
  await capture(guest, 'claim');
  await button(guest, 'Claim and start chat').click();
  await button(guest, 'Open the handover chat').click();
  await guest.getByLabel('Message', { exact: true }).fill('Meet at the library entrance at six?');
  await button(guest, 'Send').click();
  await guest.getByText('Meet at the library entrance at six?').waitFor();
  await owner.reload();
  await owner.locator('#yours').getByText('Claimed by', { exact: false }).waitFor();
  await button(owner, 'Handover chat').click();
  await owner.getByText('Meet at the library entrance at six?').waitFor();
  await owner.getByLabel('Message', { exact: true }).fill('Yes, see you there!');
  await button(owner, 'Send').click();
  await guest.getByText('Yes, see you there!').waitFor();
  await capture(guest, 'chat');
  await guest.reload();
  await guest.locator('#yours').getByText('@campus.demo').waitFor();
  await button(guest, 'Handover chat').click();
  await guest.getByText('Yes, see you there!').waitFor();
  await guest.keyboard.press('Escape');
  await button(guest, 'Mark as found').click();
  await guest.getByText('Marked as found. It is off the board.').waitFor();
  await button(guest, 'Your profile').click();
  await guest.getByText('Reveal my code').click();
  const code = await guest.locator('code').innerText();
  const other = await browser.newPage();
  await other.goto('http://localhost:5411');
  await button(other, 'Your profile').click();
  await other.getByText('Use an existing profile').click();
  await other.getByPlaceholder('Paste your private code').fill(code);
  await button(other, 'Restore profile').click();
  await button(other, 'Handover chat').click();
  await other.getByText('Yes, see you there!').waitFor();
  await other.keyboard.press('Escape');
  other.once('dialog', dialog => dialog.accept());
  await button(other, 'Confirm pickup').click();
  await button(other, 'View chat').click();
  await other.getByText(/Read-only chat/).waitFor();
  assert.deepEqual(errors, []);
  console.log('Matching, claiming, two-way chat, recovery and resolution passed');
} finally {
  await browser?.close();
  await vite?.close();
  api.kill();
  await rm(dir, { recursive: true, force: true });
}
