// Play two clients through the actual Pages modules. Only replace the CDN
// SDK loader and public config. Local RTDB and simulated Auth identities only.
import { WebSocket } from 'ws';
import { build } from 'esbuild';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import assert from 'node:assert/strict';

const addr = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '';
assert.match(addr, /^(127\.0\.0\.1|localhost):\d+$/);
const [, port] = addr.split(':');
const ns = 'demo-party-browser-v4';
const response = await fetch('http://' + addr + '/.settings/rules.json?ns=' + ns, {
  method: 'PUT',
  headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
  body: await readFile(new URL('../database.rules.json', import.meta.url), 'utf8'),
});
assert.equal(response.status, 200, await response.text());
const home = 'http://party.test/christmas-town/';
const root = new URL('../dist/', import.meta.url);
const sdk = (
  await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import * as db from 'firebase/database';
 export * from 'firebase/database';
 export {getApps,initializeApp} from 'firebase/app';
 db.forceWebSockets();
 const uid=window.testUID;
 const auth={currentUser:{uid},authStateReady:async()=>{}};
 export function getAuth(){return auth}
 export async function setPersistence(){}
 let cached;
 export function getDatabase(app){
  if(cached)return cached;
  cached=db.getDatabase(app);
  db.connectDatabaseEmulator(cached,'party.test',${Number(port)},{mockUserToken:{sub:uid,user_id:uid}});
  return cached;
 }
 `,
    },
    format: 'esm',
    platform: 'browser',
    bundle: true,
    write: false,
  })
).outputFiles[0].text;
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--no-proxy-server', '--disable-webgl', '--disable-background-networking'],
});
const sockets = new Set();
const errors = [],
  external = [];
const screen = async (p, label) => {
  await p.waitForTimeout(450);
  await p.screenshot({ path: 'test-results/406/net-' + label + '.jpg', quality: 91 });
};
const openPage = async (uid, width, height) => {
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 800,
    hasTouch: true,
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  });
  p.setDefaultTimeout(30000);
  await p.addInitScript((u) => {
    window.testUID = u;
  }, uid);
  p.on('pageerror', (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  p.on('dialog', (d) => d.accept());
  p.on('console', (m) => {
    if (m.text().includes('permission_denied')) errors.push('unexpected RTDB denial');
    if (['error', 'warning'].includes(m.type())) console.warn(uid, m.text().slice(0, 180));
  });
  await p.routeWebSocket('**/*', (ws) => {
    const url = new URL(ws.url());
    if (url.host !== 'party.test:' + port || url.pathname !== '/.ws') {
      external.push(ws.url());
      ws.close();
      return;
    }
    const socket = new WebSocket('ws://' + addr + '/.ws' + url.search);
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    const queued = [];
    socket.on('open', () => {
      for (const packet of queued) socket.send(packet);
    });
    socket.on('error', () => ws.close());
    socket.on('message', (data) => ws.send(data.toString()));
    socket.on('close', () => ws.close());
    ws.onMessage((packet) => {
      if (socket.readyState === WebSocket.OPEN) socket.send(packet);
      else queued.push(packet);
    });
    ws.onClose(() => socket.terminate());
  });
  let slow = process.argv.includes('--slow') && ['partyHost', 'partyGuest'].includes(uid);
  await p.route('**/*', async (r) => {
    const url = new URL(r.request().url());
    if (!url.href.startsWith(home)) {
      external.push(url.href);
      return r.abort();
    }
    const rel = url.pathname.slice(new URL(home).pathname.length) || 'index.html';
    const file = new URL(rel, root);
    if (process.argv.includes('--crowd') && rel === 'index.html' && uid !== 'partyHost')
      return r.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><title>QR guest</title>',
      });
    if (!file.href.startsWith(root.href)) return r.abort();
    const js = (body) => r.fulfill({ body, contentType: 'text/javascript' });
    if (process.argv.includes('--crowd') && rel === 'party-client.js')
      return js(
        (await readFile(file, 'utf8')).replace(
          'const stop = net.subscribe',
          'window.hostSnap=()=>snap; const stop = net.subscribe',
        ),
      );
    if (uid !== 'partyHost' && rel === 'covenant-host.js') errors.push('guest loaded private bank');
    if (rel === 'mock-sdk.js') {
      if (slow) {
        slow = false;
        await new Promise((resolve) => setTimeout(resolve, 11000));
        console.log('Simulated 11s cold start', uid);
      }
      return js(sdk);
    }
    if (rel === 'firebase-config.js') {
      const source = await readFile(file, 'utf8');
      return js(
        source
          .replace(/(apiKey|authDomain|projectId|appId):\s*'[^']*'/g, "$1:'" + ns + "'")
          .replace(/databaseURL:\s*'[^']*'/, "databaseURL:'https://" + ns + ".firebaseio.com'"),
      );
    }
    if (rel === 'firebase-net.js') {
      const source = await readFile(file, 'utf8');
      return js(
        source.replace(
          /function loadSDK\(\)\s*\{[\s\S]*?\n\}/,
          "function loadSDK(){return import('./mock-sdk.js')}",
        ),
      );
    }
    try {
      return await r.fulfill({ path: fileURLToPath(file) });
    } catch {
      return r.fulfill({ status: 404, body: '' });
    }
  });
  return p;
};
const click = (p, action) => p.locator('dialog.jy[open] [data-do="' + action + '"]').tap();
const text = (p, match) => p.locator('dialog.jy[open]').filter({ hasText: match }).waitFor();
const enter = async (p, name) => {
  await p.locator('.wardrobe-name input').fill(name);
  await p.locator('.wardrobe-submit').tap();
  await p.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length);
};
async function smallRoom() {
  await mkdir('test-results/406', { recursive: true });
  const h = await openPage('partyHost', 1366, 768);
  await h.goto(home + '?via=firebase');
  await h.locator('[data-view=create]').tap();
  await h.locator('#event-entry-value').fill('언약의 여정 리허설');
  await h.locator('.event-entry-form [type=submit]').tap();
  await enter(h, '진행자');
  await h.locator('#host-btn').tap();
  const image = PNG.sync.read(await h.locator('.event-qr-card canvas').screenshot());
  const invitation = jsQR(new Uint8ClampedArray(image.data), image.width, image.height)?.data;
  assert.equal(invitation, await h.locator('.event-url').inputValue());
  assert.equal(new URL(invitation).searchParams.get('via'), 'firebase');
  const g = await openPage('partyGuest', 390, 844);
  await g.goto(invitation);
  assert.equal(await g.locator('#starting a').getAttribute('href'), invitation);
  await g.locator('.wardrobe-name input').waitFor();
  await screen(g, 'qr-first');
  await g.locator('.wardrobe-tabs').waitFor({ state: 'hidden' });
  await enter(g, '은하별');
  await h.locator('#online').filter({ hasText: '2명' }).waitFor({ state: 'attached' });
  await g.locator('#chat-open').tap();
  await h.locator('#host-party').tap();
  await screen(h, 'setup');
  await click(h, 'begin');
  await g.locator('#journey-invite').waitFor();
  assert.equal(await g.locator('dialog.jy[open]').count(), 0);
  await g.locator('#town-dialog[open] .journey-call').waitFor();
  await screen(g, 'chat-invite');
  await g.locator('.journey-call').tap();
  await text(g, '입장 완료');
  await text(h, '은하별');
  assert.equal(await h.locator('[data-player=partyGuest]').inputValue(), 't0');
  await click(h, 'manage');
  const control = h.locator('.jy-manage .carol-level button');
  assert.equal(await control.innerText(), '음악 끄기');
  await h.locator('.jy-manage [data-do=manage]').tap();
  const guestAudio = g.locator('.carol-level button');
  assert.equal(await guestAudio.innerText(), '음악 켜기');
  await guestAudio.tap();
  await g.locator('.carol-level input').fill('32');
  await guestAudio.tap();
  assert.deepEqual(await g.evaluate(() => JSON.parse(localStorage.getItem('town-carol:guest'))), {
    enabled: false,
    volume: 0.32,
  });
  if (process.argv.includes('--slow')) {
    await h.evaluate(async () => {
      const db = await import('./mock-sdk.js');
      db.goOffline(db.getDatabase());
    });
    await h.waitForTimeout(1200);
    await h.evaluate(async () => {
      const db = await import('./mock-sdk.js');
      db.goOnline(db.getDatabase());
    });
    await h.locator('[data-do=next]:enabled').waitFor();
    await h.waitForTimeout(800);
    assert.equal(await h.locator('[data-player=partyGuest]').inputValue(), 't0');
    console.log('Host survived temporary transport loss');
  }
  await screen(h, 'teams');
  await screen(g, 'lobby-guest');
  await click(h, 'next');
  await text(g, '창세기 1:1');
  console.log('QR, host and guest OK');
  await screen(g, 'prologue');
  await click(h, 'next');
  await Promise.all([text(h, '창세기 3:6'), text(g, '창세기 3:6')]);
  assert.equal(
    await h.locator('section.cj-page').innerText(),
    await g.locator('section.cj-page').innerText(),
  );
  await click(h, 'next');
  await click(g, 'answer-0');
  await text(h, '1 / 1명 응답');
  await screen(h, 'quiz-host');
  await screen(g, 'quiz-guest');
  await g.reload();
  await text(g, '답변 접수 완료');
  assert.deepEqual(await g.evaluate(() => JSON.parse(localStorage.getItem('town-carol:guest'))), {
    enabled: false,
    volume: 0.32,
  });
  assert.ok(await g.locator('[data-do=answer-0]').isDisabled());
  await h.reload();
  await text(h, '1 / 1명 응답');
  console.log('Guest and host reload OK');
  await click(h, 'next');
  await text(g, '맞혔어요');
  await click(h, 'next');
  await click(g, 'answer-1');
  await text(h, '1 / 1명 응답');
  await click(h, 'next');
  await text(g, '맞혔어요');
  await click(h, 'next');
  for (const answer of [2, 1]) {
    await click(g, 'answer-' + answer);
    await text(h, '1 / 1명 응답');
    await click(h, 'next');
    await text(g, '맞혔어요');
    await click(h, 'next');
  }
  {
    await click(g, 'roll');
    await h.locator('.jy-num').waitFor();
    const die = await h.locator('.jy-num').innerText();
    assert.match(die, /[1-6]/);
    await screen(h, 'board-host');
    await screen(g, 'board-guest');
    await h.reload();
    await h.locator('.jy-num').waitFor();
    assert.equal(await h.locator('.jy-num').innerText(), die);
    await g.reload();
    await g.locator('.jy-num').waitFor();
    assert.equal(await g.locator('.jy-num').innerText(), die);
    assert.equal(await g.locator('[data-do=roll]').count(), 0);
    await g
      .locator('[data-do^=box-],.jy-teamline strong')
      .filter({ hasText: /★|선물|상자|[123]|지름길/ })
      .first()
      .waitFor();
    if (await g.locator('[data-do^=box-]').count())
      await g.locator('[data-do^=box-]').first().tap();
    await h
      .locator('.jy-teamline strong')
      .filter({ hasText: /★|지름길/ })
      .waitFor();
    await click(h, 'next');
  }
  const replacement = await openPage('newPhone', 320, 568);
  await replacement.goto(invitation);
  await enter(replacement, '겨울별');
  await replacement.locator('#journey-invite').tap();
  await text(replacement, '2장부터 참여해요');
  assert.equal(await replacement.locator('[data-do=ready],[data-do=practice]').count(), 0);
  await click(g, 'practice');
  await g.locator('.snow-tap').tap();
  await g.waitForTimeout(640);
  await g.locator('.snow-tap').tap();
  // Inspect the actual Web Audio start event alongside the live projection.
  await h.evaluate(() => {
    window.beats = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      const counter = document.querySelector('[data-jy-count]');
      if (counter && !counter.hidden)
        window.beats.push([counter.innerText, Math.round(this.frequency.value)]);
      return start.apply(this, args);
    };
  });
  await g.getByText('돌아가기', { exact: true }).last().waitFor();
  await g.waitForTimeout(720);
  await g.locator('.snow-tap').tap();
  await click(g, 'ready');
  await text(h, '1 / 1명 준비됨');
  await screen(h, 'ready');
  await click(h, 'next');
  await g.locator('.snow-tap').waitFor();
  await screen(g, 'reaction');
  // After reload the previous physics state is unavailable. Only a technical
  // result may be persisted; a new game must not be launched from the receipt.
  await g.reload();
  await text(h, '1/1 기록 도착');
  assert.deepEqual(await h.evaluate(() => window.beats), [
    ['3', 494],
    ['2', 494],
    ['1', 660],
  ]);
  console.log('PASS host visible 3 2 1 and exactly three Web Audio starts');
  await text(g, '접수 완료 · 측정 중단');
  assert.equal(await g.locator('.ct-game-dialog').count(), 0);
  await g.reload();
  await text(g, '접수 완료 · 측정 중단');
  assert.equal(await g.locator('.ct-game-dialog').count(), 0);
  await click(h, 'next');
  await text(g, '나의 기록 · 측정 중단');
  await screen(g, 'interruption');
  await h.locator('footer [data-do=approve]').waitFor();
  await click(h, 'approve');
  await click(h, 'manage');
  await h.selectOption('#jy-from', 'partyGuest');
  await h.selectOption('#jy-to', 'newPhone');
  await screen(h, 'transfer');
  await click(h, 'replace');
  await h.locator('.jy-manage').waitFor({ state: 'hidden' });
  await h.reload();
  await click(h, 'manage');
  await text(h, '은하별 → 겨울별');
  await h.locator('.jy-manage [data-do=manage]').tap();
  await click(h, 'next');
  await text(g, '창세기 3:15');
  await click(h, 'next');
  await text(g, '기기를 교체해 관람 중이에요');
  assert.equal(await g.locator('[data-do^=answer-]').count(), 0);
  await g.reload();
  await text(g, '기기를 교체해 관람 중이에요');
  await click(replacement, 'answer-0');
  await text(h, '1 / 1명 응답');
  await click(h, 'next');
  await text(replacement, '맞혔어요');
  await click(h, 'next');
  await text(g, '창세기 7:17');
  await text(replacement, '창세기 7:17');
  await replacement.reload();
  await text(replacement, '창세기 7:17');
  await h.reload();
  await text(h, '창세기 7:17');
  assert.equal(
    await h.locator('section.cj-page').innerText(),
    await g.locator('section.cj-page').innerText(),
  );
  console.log('PASS chapter 2 Noah after reveal and reload');
  await click(h, 'manage');
  await click(h, 'abort');
  await g.locator('dialog.jy[open]').waitFor({ state: 'detached' });
  await h.locator('dialog.jy[open]').waitFor({ state: 'detached' });
  await g.locator('#town-menu').tap();
  await g.locator('#town-dialog[open]').waitFor();
  assert.deepEqual(external, []);
  assert.deepEqual(errors, []);
  console.log(
    'PASS party-browser: actual QR, three Chrome contexts, replacement approved, retired phone rejoined as viewer, shared text, quiz answers + reload, one roll + reload, in-play refresh, technical result, no second attempt, village return',
  );
}
try {
  if (process.argv.includes('--crowd')) {
    const { rehearsal } = await import('./crowd406.mjs');
    await rehearsal({ browser, openPage, home, enter, click, text });
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
  } else await smallRoom();
} catch (error) {
  for (const c of browser.contexts().slice(0, 1))
    for (const p of c.pages())
      console.error(
        (
          await p
            .locator('body')
            .innerText()
            .catch(() => '')
        ).slice(-700),
      );
  throw error;
} finally {
  await browser.close();
  for (const s of sockets) s.terminate();
}
