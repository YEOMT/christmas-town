// Real Firebase SDK clients with distinct emulator UIDs. Authentication here
// uses only the RTDB emulator's mock tokens. Production Auth is never invoked.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setMaxListeners } from 'node:events';
import * as apps from 'firebase/app';
import * as data from 'firebase/database';
import { connectFirebaseTown } from '../dist/firebase-net.js';
import { sharedRibbons, RIBBON_LOCATIONS } from '../dist/ribbon-locations.js';
import { makeKey } from '../dist/room-core.js';

const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '';
if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host)) throw Error('Expected a local emulator.');
const ns = 'demo-christmas-town-31-sdk';
const origin = 'http://' + host;
globalThis.window = new EventTarget();
// Every SDK client normally gets its own browser window.
setMaxListeners(128, window);
const rules = await readFile(new URL('../database.rules.json', import.meta.url), 'utf8');
async function configure(path, method, body) {
  const result = await fetch(origin + '/' + path + '.json?ns=' + ns, {
    method,
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body,
  });
  assert.equal(result.status, 200, await result.text());
}
await configure('.settings/rules', 'PUT', rules);
await configure('', 'DELETE');
const room = 'CT-ABCD-2345';
const clients = [];
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function wait(label, fn) {
  const started = Date.now();
  while (!fn()) {
    if (Date.now() - started > 12000) throw Error('Timed out waiting for ' + label);
    await delay(40);
  }
}
function client(index) {
  const uid = 'testVisitor' + index;
  const app = apps.initializeApp(
    {
      apiKey: 'demo-only',
      projectId: ns,
      appId: 'demo-only',
      databaseURL: 'https://' + ns + '.firebaseio.com',
    },
    uid,
  );
  const db = data.getDatabase(app);
  data.connectDatabaseEmulator(db, host.split(':')[0], Number(host.split(':')[1]), {
    mockUserToken: { sub: uid, user_id: uid },
  });
  const auth = { currentUser: { uid }, authStateReady: async () => {} };
  const sdk = {
    ...apps,
    ...data,
    getApps: () => [],
    initializeApp: () => app,
    getAuth: () => auth,
    setPersistence: async () => {},
    getDatabase: () => db,
  };
  const c = {
    db,
    uid,
    app,
    async join(name, code = room) {
      this.connection = await connectFirebaseTown(
        {
          room: code,
          createEvent: name ? { name } : null,
          profile: { name: '눈꽃' + index, species: 'rabbit' },
          onState: (s) => (this.state = s),
          onStatus: (s) => (this.status = s),
        },
        sdk,
      );
      this.state = this.connection.initialState;
      assert.equal(this.status, 'online');
      assert.ok(this.state.players.some((p) => p.id === uid));
      return this;
    },
    async send(type, payload, expected = true) {
      const result = await this.connection.send(type, payload);
      assert.equal(result.ok, expected, uid + ' ' + type + ' ' + (result.error || ''));
      return result;
    },
  };
  clients.push(c);
  return c;
}
try {
  const a = await client(0).join('성탄 모임');
  const b = client(1);
  await assert.rejects(b.join(null, 'CT-ABCD-2222'), /찾을 수 없어요/);
  await assert.rejects(b.join('다른 모임'), /이미 사용/);
  await b.join();
  assert.equal(b.state.hostId, a.uid);
  await wait('two attendees', () => a.state.players.length === 2);
  await b.send('chat', { text: '안녕하세요' });
  await wait('chat', () => a.state.chat.at(-1)?.text === '안녕하세요');
  assert.equal(a.state.chat.at(-1).area, 'plaza');
  await b.send('pauseChat', { paused: true }, false);
  await a.send('pauseChat', { paused: true });
  await wait('chat pause', () => b.state.chatPaused);
  await b.send('chat', { text: '잠시' }, false);
  await a.send('chat', { text: '다음 경기를 준비해요' });
  await wait(
    'host announcement',
    () =>
      b.state.chat.at(-1)?.text === '다음 경기를 준비해요' &&
      b.state.chat.at(-1)?.playerId === a.uid,
  );
  await wait(
    'same announced messages and server times',
    () =>
      a.state.chat.length === 2 &&
      a.state.chat.every(
        (item, i) => item.time === b.state.chat[i]?.time && item.id === b.state.chat[i]?.id,
      ),
  );
  await a.send('pauseChat', { paused: false });
  const note = RIBBON_LOCATIONS[0];
  await Promise.all(
    [a, b].map((c) =>
      c.send('ribbonCollect', { area: note.area, position: note.at, ribbonId: note.id }),
    ),
  );
  await wait('shared verse', () => Object.keys(a.state.ribbons).length === 2);
  assert.equal(Object.keys(sharedRibbons(a.state.ribbons)).length, 1);
  await Promise.all(
    [a, b].map((c) => c.send('ornament', { type: 'ball', color: '#ff8070', x: 0.667, y: 0.38 })),
  );
  await wait('both decorations', () => b.state.ornaments.length === 2);
  await b.send('hostTravel', { area: 'church' }, false);
  await a.send('hostTravel', { area: 'church' });
  await wait('both inside', () => a.state.players.every((p) => p.area === 'church'));
  const attempts = await Promise.all([a, b].map((c) => c.connection.send('seat', { seat: 4 })));
  assert.equal(attempts.filter((r) => r.ok).length, 1);
  await a.send('hostTravel', { area: 'plaza' });
  await wait('both outside', () => a.state.players.every((p) => p.area === 'plaza'));
  for (const path of ['seats', 'churchSlots']) {
    const outstanding = await data.get(data.ref(a.db, 'towns/' + room + '/' + path));
    assert.equal(outstanding.val(), null, path + ' should be free after exit');
  }
  data.goOffline(b.db);
  await wait('disconnect', () => a.state.players.length === 1 && b.status === 'reconnecting');
  await b.send('chat', { text: '연결 끊김' }, false);
  data.goOnline(b.db);
  await wait('reconnect', () => a.state.players.length === 2 && b.status === 'online');
  assert.equal(b.state.ribbons[b.uid][note.id].ownerId, b.uid);
  const attemptId = makeKey();
  assert.match((await b.send('startAttempt', { gameId: 'race', attemptId }, false)).error, /종목/);
  await b.send('startAttempt', { gameId: 'tower', attemptId });
  await delay(1200);
  const result = { gameId: 'tower', attemptId, rawScore: 4000, score: 80, seconds: 1 };
  await b.send('finishAttempt', result);
  await b.send('finishAttempt', result);
  await wait('one result', () => a.state.scores[0]?.rounds === 1);
  await b.send('profile', {
    name: '봄별',
    species: 'cat',
    frames: 'wire',
    eyes: 'happy',
    hairStyle: 'sweep',
  });
  await wait(
    'avatar and standings match',
    () =>
      a.state.scores[0]?.name === '봄별' &&
      a.state.players.some(
        (p) =>
          p.name === '봄별' &&
          p.species === 'cat' &&
          p.frames === 'wire' &&
          p.eyes === 'happy' &&
          p.hairStyle === 'sweep',
      ),
  );
  await a.send('publishResults', {}, false);
  await a.send('start', { gameId: 'tower', durationSeconds: 90 });
  await wait('official start', () => b.state.round?.layoutSeed != null);
  await delay(4200);
  const roundId = b.state.round.id,
    official = { roundId, gameId: 'tower', rawScore: 500, score: 10, seconds: 1 };
  await b.send('finish', official);
  await b.send('finish', official);
  await wait(
    'separate awards',
    () => a.state.officialScores[0]?.total === 10 && a.state.scores[0].total === 80,
  );
  await a.send('end', { confirmRound: roundId });
  await a.send('publishResults');
  await wait(
    'official ceremony',
    () => b.state.finalResults?.edition === 5 && b.state.finalResults.scores[0].total === 10,
  );
  for (const n of [10, 30]) {
    await Promise.all(
      Array.from({ length: n - clients.length }, () => client(clients.length).join()),
    );
    await wait(n + ' attendees', () => a.state.players.length === n);
  }
  await a.send('hostTravel', { area: 'church' });
  await wait(
    'thirty admitted',
    () => a.state.players.filter((p) => p.area === 'church').length === 30,
  );
  assert.equal(new Set(a.state.players.map((p) => p.churchSlot)).size, 30);
  const late = await client(30).join();
  await wait('31 attendees', () => a.state.players.length === 31);
  await a.send('hostTravel', { area: 'church' }, false);
  await late.send('enterArea', { area: 'church' }, false);
  await b.send('enterArea', { area: 'plaza' });
  await wait(
    'free admission',
    () => late.state.players.filter((p) => p.area === 'church').length === 29,
  );
  await late.send('enterArea', { area: 'church' });
  await b.send('closeEvent', {}, false);
  await a.send('closeEvent');
  await wait('closed', () => late.state.closed);
  await assert.rejects(client(31).join(), /마감/);
  console.log(
    'Firebase SDK + RTDB emulator passed: 2/10/30/31 clients, QR room permissions, presence, concurrent seat, occupancy, notes, tree, chat, duplicate score, ceremony and close.',
  );
} finally {
  for (const c of clients) c.connection?.close();
  await delay(250);
  await Promise.all(clients.map(({ app }) => apps.deleteApp(app)));
}
