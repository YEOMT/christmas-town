import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RIBBON_LOCATIONS, sharedRibbons } from '../dist/ribbon-locations.js';
import {
  PLAZA_ENTRY,
  applyAction,
  freshState,
  identifyHost,
  makeKey,
  newPlayer,
  visibleState,
} from '../dist/room-core.js';
import { connectTown } from '../dist/town-net.js';

function room() {
  const state = freshState();
  state.players = ['alice', 'bob'].map((id, index) => newPlayer(id, { name: id }, index + 1));
  return identifyHost(state);
}
test('twelve notes contribute once per location even across ties, retries and disconnected players', () => {
  const s = room();
  assert.deepEqual(PLAZA_ENTRY, { x: 0.477, y: 0.575 });
  assert.deepEqual(
    ['plaza', 'church', 'cafe'].map(
      (area) => RIBBON_LOCATIONS.filter((note) => note.area === area).length,
    ),
    [8, 3, 1],
  );
  for (const [index, { area, id, at }] of RIBBON_LOCATIONS.entries()) {
    const player = index % 2 ? 'alice' : 'bob';
    applyAction(s, player, 'enterArea', { area });
    applyAction(s, player, 'move', at);
    applyAction(s, player, 'ribbonCollect', { ribbonId: id }, 1000 + index);
    applyAction(s, player, 'ribbonCollect', { ribbonId: id }, 2000 + index);
    assert.equal(Object.keys(sharedRibbons(s.ribbons)).length, index + 1);
    assert.equal(sharedRibbons(s.ribbons)[id].earnedAt, 1000 + index);
  }
  assert.equal(Object.keys(s.ribbons.alice).length, 6);
  assert.equal(Object.keys(s.ribbons.bob).length, 6);
  const { area, id, at } = RIBBON_LOCATIONS[0];
  applyAction(s, 'alice', 'enterArea', { area });
  applyAction(s, 'alice', 'move', at);
  applyAction(s, 'alice', 'ribbonCollect', { ribbonId: id }, 1000);
  s.players = [];
  const notes = sharedRibbons(visibleState(s).ribbons);
  assert.equal(Object.keys(notes).length, 12);
  assert.equal(notes[id].ownerId, 'alice');
  assert.equal(s.ribbons.bob[id].ownerId, 'bob');
  assert.deepEqual(Object.keys(notes[id]).sort(), ['earnedAt', 'location', 'name', 'ownerId']);
  assert.deepEqual(sharedRibbons({ eve: { [id]: notes[id] } }), {});
  assert.deepEqual(visibleState(s).scores, []);
});

test('each church visitor lights one shared candle and retired activities are unavailable', () => {
  const s = room();
  assert.throws(() => applyAction(s, 'alice', 'candle', {}));
  for (const id of ['alice', 'bob']) {
    applyAction(s, id, 'enterArea', { area: 'church' });
    applyAction(s, id, 'candle', {});
    applyAction(s, id, 'candle', {});
    applyAction(s, id, 'enterArea', { area: 'plaza' });
  }
  assert.deepEqual(visibleState(s).candles, { alice: true, bob: true });
  for (const type of ['questStart', 'partyStart', 'raffle', 'partyAction'])
    assert.throws(() => applyAction(s, 'alice', type, {}));
});

test('tower floors track the tallest run independently of the high score', () => {
  const s = room();
  for (const [floors, rawScore] of [
    [15, 2500],
    [18, 2000],
    [9, 1200],
  ]) {
    const attemptId = makeKey(),
      gameId = 'tower';
    applyAction(s, 'alice', 'startAttempt', { gameId, attemptId }, 1000);
    const result = { gameId, attemptId, rawScore, score: 100, seconds: 3 };
    for (const invalid of [-1, 1.5, 751, rawScore / 100 + 1])
      assert.throws(() =>
        applyAction(s, 'alice', 'finishAttempt', { ...result, floors: invalid }, 5000),
      );
    applyAction(s, 'alice', 'finishAttempt', { ...result, floors }, 5000);
  }
  const { games, latest } = visibleState(s).scores[0];
  assert.equal(games.tower.floors, 18);
  assert.equal(games.tower.rawScore, 2500);
  assert.equal(latest.floors, 9);
});

test('solo notes and candles survive leaving and rejoining', async (t) => {
  const memory = new Map();
  const storage = { getItem: (k) => memory.get(k) || null, setItem: (k, v) => memory.set(k, v) };
  for (const [key, value] of Object.entries({
    window: new EventTarget(),
    localStorage: storage,
    sessionStorage: storage,
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() =>
      previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key],
    );
  }
  let state;
  const open = () =>
    connectTown({
      solo: true,
      profile: { name: '친구' },
      onState: (s) => {
        state = s;
      },
    });
  const first = await open();
  const { id, area, at } = RIBBON_LOCATIONS[0];
  try {
    assert.equal(
      (await first.send('ribbonCollect', { ribbonId: id, area, position: at })).ok,
      true,
    );
    assert.equal((await first.send('enterArea', { area: 'church' })).ok, true);
    assert.equal((await first.send('candle', {})).ok, true);
  } finally {
    first.close();
  }
  const second = await open();
  try {
    assert.equal(first.id, second.id);
    assert.equal((await second.send('move', PLAZA_ENTRY)).ok, true);
    assert.equal(sharedRibbons(state.ribbons)[id].ownerId, second.id);
    assert.equal(state.candles[second.id], true);
  } finally {
    second.close();
  }
});

test(
  'Node room shares notes between visitors and reloads both candles and notes after restart',
  { timeout: 12000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), 'town-room-test-'));
    let child, base;
    async function start() {
      child = spawn(process.execPath, ['server.mjs'], {
        cwd: new URL('../', import.meta.url),
        env: { ...process.env, PORT: '0', TOWN_DATA_DIR: dir },
      });
      const [chunk] = await once(child.stdout, 'data');
      const [, port] = /localhost:(\d+)/.exec(chunk.toString());
      base = 'http://127.0.0.1:' + port + '/api/town/test-world/';
    }
    async function stop() {
      if (child?.exitCode === null && child.signalCode === null) {
        const closed = once(child, 'exit');
        child.kill();
        await closed;
      }
    }
    t.after(async () => {
      await stop();
      await rm(dir, { recursive: true, force: true });
    });
    async function post(route, body, token) {
      const response = await fetch(base + route, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
        },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      assert.equal(response.status, 200, JSON.stringify(data.error));
      return data;
    }
    const visitor = { profile: { name: '첫 방문자' } };
    await start();
    const alice = await post('join', visitor);
    const act = (type, payload = {}) => post('action', { type, payload }, alice.token);
    const { id, at } = RIBBON_LOCATIONS[0];
    await act('move', at);
    await act('ribbonCollect', { ribbonId: id });
    await act('enterArea', { area: 'church' });
    await act('candle');
    const bob = await post('join', { profile: { name: '두 번째 방문자' } });
    assert.equal(sharedRibbons(bob.state.ribbons)[id].ownerId, alice.id);
    assert.deepEqual(bob.state.candles, { [alice.id]: true });
    await stop();
    await start();
    const restored = await post('join', visitor, alice.token);
    assert.equal(restored.id, alice.id);
    assert.deepEqual(restored.state.ribbons, bob.state.ribbons);
    assert.deepEqual(restored.state.candles, bob.state.candles);
  },
);
