// Local-only Node LAN integration. Every participant has a separate HTTP
// identity and an event stream, including when two people choose the same name.
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeEventCode } from '../dist/room-entry.js';
import { PROTOCOL_VERSION } from '../dist/firebase-config.js';

const directory = await mkdtemp(join(tmpdir(), 'town-lan-check-'));
const room = makeEventCode();
const child = spawn(process.execPath, ['server.mjs'], {
  cwd: new URL('../', import.meta.url),
  env: { ...process.env, PORT: '0', TOWN_DATA_DIR: directory },
  windowsHide: true,
});
const attendees = [];
try {
  const [line] = await once(child.stdout, 'data');
  const origin = 'http://127.0.0.1:' + /localhost:(\d+)/.exec(String(line))[1];
  const path = origin + '/api/town/' + room + '/';
  async function request(url, token, payload, expected = 200) {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    assert.equal(response.status, expected, body.error);
    return body;
  }
  const joinRoom = async (token, title, expected, base = path) =>
    request(
      base + 'join',
      token,
      {
        profile: { name: '성탄 친구' },
        protocol: PROTOCOL_VERSION,
        ...(title ? { createEvent: { name: title } } : {}),
      },
      expected,
    );
  async function participant(title, base = path) {
    const { token, id, state } = await joinRoom(null, title, 200, base);
    const controller = new AbortController();
    const stream = await fetch(base + 'events', {
      signal: controller.signal,
      headers: { Authorization: 'Bearer ' + token },
    });
    const visitor = {
      id,
      token,
      state,
      controller,
      send: (type, payload, expected) =>
        request(base + 'action', token, { type, payload }, expected),
    };
    attendees.push(visitor);
    visitor.read = (async () => {
      let buffered = '';
      for await (const chunk of stream.body.pipeThrough(new TextDecoderStream())) {
        buffered += chunk;
        let end;
        while ((end = buffered.indexOf('\n\n')) !== -1) {
          const frame = buffered.slice(0, end);
          buffered = buffered.slice(end + 2);
          if (!frame.startsWith('data: ')) continue;
          const update = JSON.parse(frame.slice(6));
          if (update.state) visitor.state = update.state;
          else
            for (const player of update.changes) {
              const pos = visitor.state.players.findIndex((p) => p.id === player.id);
              if (pos >= 0) visitor.state.players[pos] = player;
            }
        }
      }
    })().catch((e) => {
      if (!controller.signal.aborted) visitor.error = e;
    });
    return visitor;
  }
  async function until(label, condition) {
    const deadline = Date.now() + 5000;
    while (!condition()) {
      if (Date.now() > deadline) throw Error('Timed out waiting for ' + label);
      await new Promise((r) => setTimeout(r, 35));
    }
  }
  await joinRoom(null, null, 422);
  assert.equal((await fetch(path + 'meta')).status, 404);
  const a = await participant('한마음 성탄 모임');
  assert.equal((await (await fetch(path + 'meta')).json()).name, '한마음 성탄 모임');
  await joinRoom(null, '이미 있는 모임', 409);
  const retry = await joinRoom(a.token, '한마음 성탄 모임');
  assert.equal(retry.id, a.id);
  const b = await participant();
  await until('both visitors', () => a.state.players.length === 2);
  assert.equal(b.state.hostId, a.id);
  await b.send('chat', { text: '안녕하세요' });
  await until('guest chat delivered', () => a.state.chat[0]?.text === '안녕하세요');
  await a.send('pauseChat', { paused: true });
  await b.send('chat', { text: '대기' }, 400);
  await a.send('chat', { text: '채팅 정지 중 안내' });
  await until('announcement during pause', () => b.state.chat.at(-1)?.playerId === a.id);
  await a.send('pauseChat', { paused: false });
  const c = await participant();
  await until('three visitors', () => a.state.players.length === 3);
  await a.send('start', { gameId: 'tower', durationSeconds: 80 });
  await until(
    'same seed',
    () => b.state.round && b.state.round.layoutSeed === c.state.round?.layoutSeed,
  );
  const roundId = b.state.round.id;
  await new Promise((r) => setTimeout(r, 4150));
  await Promise.all(
    [a, b, c].map((p, i) =>
      p.send('finish', {
        roundId,
        gameId: 'tower',
        score: 2 + i,
        rawScore: 100 + 50 * i,
        seconds: 0.1,
        floors: 1,
      }),
    ),
  );
  await until('all receipts', () => a.state.officialScores.length === 3);
  await a.send('end', {});
  console.log('PASS three local clients same layout and concurrent official submissions');
  for (const n of [10, 30]) {
    await Promise.all(Array.from({ length: n - attendees.length }, () => participant()));
    await until(n + ' users', () => attendees.every((c) => c.state.players.length === n));
    assert.equal(new Set(attendees.map((c) => c.id)).size, n);
  }
  await a.send('hostTravel', { area: 'church' });
  await until('30 entries', () => b.state.players.every((p) => p.area === 'church'));
  const seats = await Promise.all(
    [a, b].map((c) =>
      c.send('seat', { seat: 4 }).then(
        () => true,
        (error) => {
          assert.match(error.message, /다른 친구/);
          return false;
        },
      ),
    ),
  );
  assert.equal(seats.filter(Boolean).length, 1);
  const extra = await participant();
  await until('31 users', () => a.state.players.length === 31);
  await a.send('hostTravel', { area: 'church' }, 400);
  await extra.send('enterArea', { area: 'church' }, 400);
  await b.send('enterArea', { area: 'plaza' });
  await extra.send('enterArea', { area: 'church' });
  await until(
    'vacant admission reused',
    () => a.state.players.find((p) => p.id === extra.id)?.area === 'church',
  );
  const other = await participant('독립 모임', origin + '/api/town/' + makeEventCode() + '/');
  assert.equal(other.state.chat.length, 0);
  assert.equal(other.state.players.length, 1);
  await b.send('closeEvent', {}, 400);
  await a.send('closeEvent', {});
  await until('close', () => extra.state.closed);
  await joinRoom(null, null, 410);
  for (const c of attendees) assert.ifError(c.error);
  console.log(
    'Node LAN passed: 2/10/30/31 SSE attendees, different rooms, host recovery, seat competition, chat and closure.',
  );
} finally {
  for (const c of attendees) c.controller.abort();
  if (child.exitCode === null && child.signalCode === null) {
    const exit = once(child, 'exit');
    child.kill();
    await exit;
  }
  await rm(directory, { recursive: true, force: true });
}
