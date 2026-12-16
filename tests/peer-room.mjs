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

// Reuse the two real WebRTC browser contexts, without coupling this protocol
// check to host drawer labels or to timing of animated transitions.
async function exerciseHall(host, guest) {
  const connect = (page, isHost) =>
    page.evaluate(async (isHost) => {
      const { connectPeerTown } = await import('./peer-net.js');
      const connection = await connectPeerTown({
        room: 'CT-KMNR-WXYZ',
        profile: { name: isHost ? '진행자' : '아기별', species: 'cat' },
        identity: { set() {}, close() {} },
        createEvent: isHost ? { name: '별빛 마을' } : null,
        onState() {},
        onStatus() {},
      });
      window.roomTest = connection;
      connection.party.subscribe((packet) => {
        window.hallPacket = packet;
      });
      return connection.id;
    }, isHost);
  await connect(host, true);
  const visitor = await connect(guest, false);
  await host.evaluate(async () => {
    const { sampleBank } = await import('./covenant-host.js');
    await roomTest.party.create({ config: { quizSeconds: 40, sample: true } }, sampleBank());
  });
  await guest.waitForFunction(() => hallPacket?.state?.phase === 'lobby');
  assert.equal(await guest.evaluate(() => hallPacket.bank), null);
  await guest.evaluate(() => roomTest.party.enter(hallPacket.state));
  await host.waitForFunction((id) => hallPacket.visits[id] === hallPacket.state.sessionId, visitor);
  await host.evaluate(async (id) => {
    for (const cmd of [{ type: 'next', teams: { [id]: 't2' } }, { type: 'next' }, { type: 'next' }])
      await roomTest.party.commit(hallPacket.state, null, null, cmd);
  }, visitor);
  await guest.waitForFunction(() => hallPacket.state.phase === 'quiz');
  assert.deepEqual(await guest.evaluate(() => hallPacket.state.roster), { [visitor]: 't2' });
  assert.equal(
    await guest.evaluate(() => Object.hasOwn(hallPacket.state.question, 'answer')),
    false,
  );
  const answer = (n) =>
    guest.evaluate((n) => roomTest.party.submit(hallPacket.state, 'answers', { answer: n }), n);
  await answer(0);
  await assert.rejects(answer(1));
  await host.waitForFunction((id) => hallPacket.inputs.answers?.[id]?.answer === 0, visitor);
  await host.evaluate(() => roomTest.party.commit(hallPacket.state, null, null, { type: 'next' }));
  await guest.waitForFunction(() => hallPacket.state.phase === 'reveal');
  assert.deepEqual(await guest.evaluate(() => hallPacket.state.quiz[0]), {
    correct: 0,
    byTeam: { t2: 1 },
    submitted: 1,
  });
  // Continue across the same WebRTC channels to check that all later
  // scenes, serialized movements, receipts and closing steps survive relay.
  const rollTurns = new Set(),
    phases = [],
    games = [],
    closing = [];
  for (let step = 0; step < 130; step++) {
    const s = await guest.evaluate(() => hallPacket.state);
    if (s.phase === 'closed') break;
    phases.push(s.phase);
    const submit = async (type, value) => {
      await guest.evaluate(
        ([type, value]) => roomTest.party.submit(hallPacket.state, type, value),
        [type, value],
      );
      await host.waitForFunction(([type, id]) => !!hallPacket.inputs[type]?.[id], [type, visitor]);
    };
    let command = 'next';
    if (s.phase === 'quiz') await submit('answers', { answer: 0 });
    if (s.phase === 'board') {
      const p = s.paths.t2;
      if (!p.die) {
        assert.equal(s.boardTurnIndex, 1);
        assert.ok(!rollTurns.has(s.boardTurnId));
        rollTurns.add(s.boardTurnId);
        await submit(
          'rolls',
          s.teams[2].shortcutReady ? { ok: true, route: 'shortcut' } : { ok: true },
        );
        command = 'process';
      } else if (p.awaitBox) {
        await submit('boxes', { box: 0 });
        command = 'process';
      } else assert.equal(p.travelTrace.at(-1), p.node);
    }
    if (s.phase === 'ready') await submit('ready', { ok: true });
    if (s.phase === 'game') {
      games.push(s.gameId);
      const attemptId = s.attempts[visitor];
      await submit('starts', { attemptId });
      await guest.waitForTimeout(Math.max(0, s.startsAt - Date.now() + 110));
      await submit('results', {
        attemptId,
        gameId: s.gameId,
        rulesVersion: s.rulesVersion,
        status: 'ok',
        rawScore: 10,
        seconds: 1,
        detail: '기록',
      });
    }
    if (s.phase === 'epilogue') closing.push(s.closingStep);
    await host.evaluate(
      (type) => roomTest.party.commit(hallPacket.state, null, null, { type }),
      command,
    );
    await guest.waitForFunction((rev) => hallPacket.state.revision > rev, s.revision);
  }
  assert.equal(phases.filter((k) => k === 'reveal').length, 20);
  assert.deepEqual(games, ['reaction', 'ski', 'bowling', 'starlight', 'gifts', 'tower']);
  assert.equal(rollTurns.size, 5);
  assert.deepEqual(closing, ['verse', 'prayer', 'farewell']);
  assert.equal(await guest.evaluate(() => hallPacket.state.phase), 'closed');
  console.log('PASS WebRTC 20 reveals, five boards, six game receipts, three closing steps');
  await guest.evaluate(() => roomTest.close());
  await host.evaluate(() => roomTest.close());
}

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
    p.setDefaultTimeout(30000);
    p.setDefaultNavigationTimeout(60000);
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
  await host.goto(home + '?via=peer');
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
  assert.equal(new URL(invitation).searchParams.get('via'), 'peer');
  assert.equal(new URL(invitation).searchParams.size, 2);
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
  await other.goto(home + '?via=peer&room=CT-ABCD-2345');
  await other.locator('#town-dialog').filter({ hasText: '모임을 찾지 못했어요' }).waitFor();
  assert.equal(await other.locator('.wardrobe-dialog').count(), 0);
  assert.equal(await other.locator('.event-qr-card').count(), 0);
  await exerciseHall(host, guest);
  assert.deepEqual(outside, []);
  assert.deepEqual(errors, []);
  console.log(
    'Pages + real WebRTC passed: actual QR, two contexts, chat, dropped channel recovery, reload, unknown room rejected, private hall entry, quiz and reveal. Local signalling only.',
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
  // Keep signalling live until reconnecting clients have stopped.
  try {
    if (browser) {
      for (const context of browser.contexts()) await context.close();
      await browser.close();
    }
  } finally {
    for (const s of relay.clients) s.terminate();
    relay.close();
  }
}
