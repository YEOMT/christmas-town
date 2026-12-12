// Real PeerJS + WebRTC data channels in separate browser contexts. Serve the
// Pages origin from dist, replace signalling with a loopback-only relay and
// turn off all STUN/TURN. No GitHub, PeerJS Cloud or Firebase access.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';

const home = 'https://example.github.io/christmas-town/';
const relay = new WebSocketServer({ host: '127.0.0.1', port: 0 });
await once(relay, 'listening');
const sockets = new Map(),
  errors = [],
  outside = [];
let offers = 0;
relay.on('connection', (socket, req) => {
  const id = new URL(req.url, 'http://localhost/').searchParams.get('id');
  if (sockets.has(id)) {
    socket.send(JSON.stringify({ type: 'ID-TAKEN' }));
    return;
  }
  sockets.set(id, socket);
  socket.on('close', () => {
    if (sockets.get(id) === socket) sockets.delete(id);
  });
  socket.on('message', (msg) => {
    const packet = JSON.parse(msg.toString());
    if (packet.type === 'HEARTBEAT') return;
    if (packet.type === 'OFFER') offers++;
    if (/CT-[A-Z2-9]{4}-[A-Z2-9]{4}|모임|진행자|아기별/.test(msg.toString()))
      errors.push('application data in signalling');
    const dst = sockets.get(packet.dst);
    if (dst) dst.send(JSON.stringify({ ...packet, src: id }));
    else socket.send(JSON.stringify({ type: 'EXPIRE', src: packet.dst }));
  });
  socket.send(JSON.stringify({ type: 'OPEN' }));
});

let browser;
try {
  const options = {
    args: [
      '--disable-webgl',
      '--no-proxy-server',
      '--disable-background-networking',
      '--disable-features=WebRtcHideLocalIpsWithMdns',
    ],
  };
  browser = await chromium
    .launch({ ...options, channel: 'chrome' })
    .catch(() => chromium.launch(options));
  async function page(width, height) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    const p = await context.newPage();
    p.setDefaultTimeout(15000);
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.error(e);
    });
    await p.route('**/*', async (route) => {
      const url = route.request().url();
      if (!url.startsWith(home)) {
        outside.push(url);
        return route.abort();
      }
      const path = new URL(url).pathname.slice(new URL(home).pathname.length) || 'index.html';
      const file = new URL('../dist/' + path, import.meta.url);
      if (!file.href.startsWith(new URL('../dist/', import.meta.url).href)) return route.abort();
      try {
        await access(file);
      } catch {
        return route.fulfill({ status: 404, body: '' });
      }
      await route.fulfill({ path: fileURLToPath(file) });
    });
    await p.routeWebSocket('**/*', (ws) => {
      const socket = new WebSocket(
        'ws://127.0.0.1:' + relay.address().port + new URL(ws.url()).search,
      );
      socket.on('message', (msg) => ws.send(msg.toString()));
      socket.on('close', () => ws.close());
      ws.onMessage((msg) => socket.send(msg));
      ws.onClose(() => socket.close());
    });
    await p.addInitScript(() => {
      window.rtc = [];
      window.RTCPeerConnection = class extends RTCPeerConnection {
        constructor(config) {
          super({ ...config, iceServers: [] });
          window.rtc.push(this);
        }
      };
    });
    return p;
  }
  const host = await page(1320, 830);
  await host.goto(home);
  await host.locator('[data-view=create]').tap();
  assert.equal(sockets.size, 0);
  await host.locator('#event-entry-value').fill('겨울 모임');
  await host.locator('.event-entry-form [type=submit]').tap();
  await host.locator('.wardrobe-name input').fill('진행자');
  await host.locator('.wardrobe-submit').tap();
  await host.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length);
  assert.equal(await host.locator('#town-dialog[open]').count(), 0);
  await host.getByRole('button', { name: '진행자 메뉴' }).tap();
  await host.locator('#town-dialog.host-docked[open]').waitFor();
  await host.locator('.event-qr-note').filter({ hasText: '새로고침' }).waitFor();
  const qr = host.locator('.event-qr-card canvas');
  const image = PNG.sync.read(await qr.screenshot());
  const invitation = jsQR(new Uint8ClampedArray(image.data), image.width, image.height)?.data;
  assert.equal(invitation, await host.locator('.event-url').inputValue());
  assert.equal(invitation, host.url());
  assert.equal(new URL(invitation).searchParams.size, 1);
  const guest = await page(390, 844);
  await guest.goto(invitation);
  await guest.locator('#wardrobe-title').filter({ hasText: '겨울 모임' }).waitFor();
  assert.match(await host.locator('#online').textContent(), /^1명/);
  await guest.locator('.wardrobe-name input').fill('아기별');
  await guest.locator('.wardrobe-submit').tap();
  const connected = (p) =>
    p.locator('#online').filter({ hasText: '2명' }).waitFor({ state: 'attached' });
  await Promise.all([connected(host), connected(guest)]);
  assert.equal(await guest.locator('#host-btn').isVisible(), false);
  assert.equal(await host.locator('#town-dialog [data-live-count]').textContent(), '2');
  await host.locator('#dialog-x').tap();
  for (const p of [host, guest]) {
    await p.locator('#town-menu').tap();
    await p.getByRole('button', { name: /마을 채팅/ }).tap();
  }
  const chat = async (a, b, text) => {
    await a.locator('#chat-input').fill(text);
    await a.locator('#chat-send').tap();
    await b.locator('#chat-log').filter({ hasText: text }).waitFor();
  };
  await chat(guest, host, '성탄 축하해요');
  await chat(host, guest, '반가워요');
  const before = offers;
  await guest.evaluate(() => window.rtc.forEach((c) => c.close()));
  await guest.locator('#online').filter({ hasText: '재연결' }).waitFor({ state: 'attached' });
  await connected(guest);
  assert.ok(offers > before);
  await chat(guest, host, '다시 만났어요');
  await guest.reload();
  await connected(guest);
  assert.equal(await guest.locator('.wardrobe-dialog').count(), 0);
  await host.locator('#dialog-x').tap();
  await host.locator('#host-btn').tap();
  await host.locator('#host-destination').selectOption('church');
  await host.locator('#host-travel').tap();
  await guest.locator('#scene-name').filter({ hasText: '예배당' }).waitFor({ state: 'attached' });
  await host.locator('#scene-name').filter({ hasText: '예배당' }).waitFor({ state: 'attached' });
  await host.locator('#host-btn').tap();
  await host.locator('#town-dialog[open]').waitFor({ state: 'detached' });
  const other = await page(390, 844);
  await other.goto(home + '?room=CT-ABCD-2345');
  await other.locator('#town-dialog').filter({ hasText: '모임을 찾지 못했어요' }).waitFor();
  assert.equal(await other.locator('.wardrobe-dialog').count(), 0);
  assert.equal(await other.locator('.event-qr-card').count(), 0);
  assert.deepEqual(outside, []);
  assert.deepEqual(errors, []);
  console.log(
    'Pages + real WebRTC passed: actual QR, two contexts, chat, dropped channel recovery, reload, unknown room rejected. Local signalling only.',
  );
} catch (e) {
  if (browser)
    for (const context of browser.contexts())
      for (const p of context.pages())
        console.error(
          (
            await p
              .locator('body')
              .innerText()
              .catch(() => '')
          ).slice(0, 600),
        );
  throw e;
} finally {
  for (const s of relay.clients) s.terminate();
  relay.close();
  if (browser) {
    for (const context of browser.contexts()) await context.close();
    await browser.close();
  }
}
