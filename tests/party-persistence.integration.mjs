// Explicit integration check: starts an isolated local server twice.
// Run with: node tests/party-persistence.integration.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createParty, partyElapsed } from '../dist/party-model.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dataDir = await mkdtemp(join(tmpdir(), 'christmas-town-party-persistence-'));
const room = 'CT-TEST-5678';
let server;
let origin;
async function start() {
  server = spawn(process.execPath, ['server.mjs'], {
    cwd: root,
    env: { ...process.env, PORT: '0', TOWN_DATA_DIR: dataDir },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  origin = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error('Server did not become ready')), 10000);
    let output = '';
    server.stdout.on('data', (chunk) => {
      output += chunk;
      const match = /http:\/\/localhost:(\d+)/.exec(output);
      if (match) {
        clearTimeout(timeout);
        resolve('http://127.0.0.1:' + match[1]);
      }
    });
    server.stderr.on('data', (chunk) => {
      output += chunk;
    });
    server.once('exit', (code) => {
      clearTimeout(timeout);
      reject(Error('Server exited: ' + code + ' ' + output));
    });
  });
}
async function stop() {
  if (!server || server.exitCode != null) return;
  const exited = once(server, 'exit');
  server.kill('SIGTERM');
  await exited;
  server = null;
}
async function request(operation, payload, token) {
  const response = await fetch(`${origin}/api/town/${room}/${operation}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });
  return { status: response.status, ...(await response.json()) };
}
async function action(client, type, payload) {
  const result = await request('action', { type, payload }, client.token);
  assert.equal(result.ok, true, `${type}: ${result.status} ${result.error}`);
}
try {
  await start();
  const host = await request('join', {
    profile: { name: '진행자' },
    createEvent: { name: '성탄 행사' },
  });
  const guest = await request('join', { profile: { name: '친구' } });
  assert.equal(host.status, 200);
  assert.equal(guest.state.hostId, host.id);
  const setup = { id: 'party-persist', teams: [{ name: '별빛' }, { name: '눈꽃' }], seed: 17 };
  await action(host, 'party', { action: { type: 'setup', config: setup } });
  await action(host, 'partyJoin', { teamId: 'team-1' });
  await action(guest, 'partyJoin', { teamId: 'team-2' });
  const board = createParty(setup);
  board.phase = 'mini-playing';
  board.mini = {
    id: 'party-persist-mini-1',
    gameId: 'tower',
    seed: 17,
    results: {},
    representatives: {},
    playingTeamId: null,
  };
  board.history = Array.from({ length: 150 }, (_, index) => ({
    at: Date.now(),
    round: 1,
    message: `행사 진행 기록 ${index}`,
  }));
  const restore = { type: 'party', payload: { action: { type: 'restore', state: board } } };
  assert.ok(Buffer.byteLength(JSON.stringify(restore)) > 4096);
  assert.equal((await request('action', restore, guest.token)).status, 413);
  await action(host, restore.type, restore.payload);
  await action(host, 'party', { action: { type: 'resume' } });
  const result = {
    partyId: board.id,
    miniId: board.mini.id,
    gameId: 'tower',
    teamId: 'team-2',
    rawScore: 8877,
    seconds: 19.5,
  };
  await action(guest, 'partyResult', result);
  await action(guest, 'questMove', {
    teamId: 'shared',
    x: 310,
    y: 376,
    direction: 'front',
    walking: false,
  });
  await action(guest, 'quest', { teamId: 'shared', action: { type: 'collect', pieceId: 0 } });
  await action(guest, 'move', { x: 0.105, y: 0.831, direction: 'left' });
  await action(guest, 'ribbonCollect', { ribbonId: 'snow-lamp' });
  const saved = JSON.parse(await readFile(join(dataDir, room + '.json'), 'utf8'));
  assert.equal(saved.partyResults[board.mini.id]['team-2'].rawScore, 8877);
  assert.equal(saved.quests.shared.collected[0], true);
  assert.equal(saved.questLeaders.shared, guest.id);
  assert.equal(saved.ribbons[guest.id]['snow-lamp'].ticketId, guest.id + ':snow-lamp');
  const elapsed = partyElapsed(saved.party, saved.party.snapshotAt);
  await stop();
  await start();
  const returnedGuest = await request('join', { profile: { name: '친구' } }, guest.token);
  assert.equal(returnedGuest.id, guest.id);
  assert.equal(returnedGuest.state.hostId, null, 'returning guest cannot take over absent host');
  const returnedHost = await request('join', { profile: { name: '진행자' } }, host.token);
  const state = returnedHost.state;
  assert.equal(state.hostId, host.id);
  assert.equal(state.party.phase, 'mini-playing');
  assert.ok(state.party.pausedAt, 'restart freezes the active board');
  assert.equal(state.party.history.length, 150);
  assert.ok(Math.abs(partyElapsed(state.party) - elapsed) < 0.01, 'offline time is excluded');
  assert.equal(state.partyMembers[guest.id].teamId, 'team-2');
  assert.equal(state.partyResults[board.mini.id]['team-2'].playerId, guest.id);
  assert.equal(state.quests.shared.collected[0], true);
  assert.equal(state.questLeaders.shared, guest.id);
  assert.deepEqual(state.ribbons, saved.ribbons);
  await action(returnedGuest, 'ribbonCollect', { ribbonId: 'snow-lamp' });
  assert.deepEqual(state.questPlayers, {}, 'live avatar coordinates are not revived after restart');
  await action(returnedHost, 'party', { action: { type: 'resume' } });
  await action(returnedGuest, 'partyResult', result);
  const duplicate = await request(
    'action',
    { type: 'partyResult', payload: { ...result, rawScore: 9999 } },
    guest.token,
  );
  assert.equal(duplicate.status, 400);
  console.log(
    'Server restart persistence: board, paused clock, team membership/results, quest pieces/leader, stable host identity, large host restore and result idempotency passed.',
  );
} finally {
  await stop();
  await rm(dataDir, { recursive: true, force: true });
}
