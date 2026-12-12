// Run against a LOCAL Realtime Database emulator only. Never contacts a live project.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gameIds } from '../dist/room-core.js';
import { ARCADE_SCORE_TARGETS } from '../dist/score-rules.js';
const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9017';
if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host)) throw Error('Use a loopback emulator address.');
const namespace = 'demo-christmas-town-rules';
const root = `http://${host}`;
const rules = await readFile(new URL('../database.rules.json', import.meta.url), 'utf8');
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
const token = (uid) =>
  `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: `https://securetoken.google.com/${namespace}`, aud: namespace, auth_time: Math.floor(Date.now() / 1000), iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600, sub: uid, user_id: uid, firebase: { sign_in_provider: 'anonymous', identities: {} } })}.`;
async function request(path, { uid = null, method = 'GET', body, admin = false } = {}) {
  const url = new URL(`${root}/${path}.json`);
  url.searchParams.set('ns', namespace);
  if (uid) url.searchParams.set('auth', token(uid));
  const response = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(admin ? { Authorization: 'Bearer owner' } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  return { status: response.status, text, json: () => JSON.parse(text) };
}
const adminReset = await request('', { method: 'PUT', body: null, admin: true });
assert.equal(adminReset.status, 200, adminReset.text);
const install = await request('.settings/rules', {
  method: 'PUT',
  body: JSON.parse(rules),
  admin: true,
});
assert.equal(install.status, 200, install.text);
let passed = 0;
async function allow(label, path, options = {}) {
  const r = await request(path, options);
  assert.equal(r.status, 200, `${label}: ${r.text}`);
  passed++;
  return r;
}
async function deny(label, path, options = {}) {
  const r = await request(path, options);
  assert.ok([400, 401, 403].includes(r.status), `${label}: unexpectedly ${r.status} ${r.text}`);
  passed++;
}
const room = 'towns/CT-ABCD-2345';
const alice = 'host-alice',
  bob = 'guest-bob',
  eve = 'outsider-eve',
  now = Date.now();
const meta = { creatorId: alice, name: '성탄 마을 규칙 검사', createdAt: now };
const player = (uid) => ({
  id: uid,
  name: '마을 친구',
  joinedAt: now,
  x: 0.5,
  y: 0.8,
  area: 'plaza',
  direction: 'front',
  color: '#B95756',
  species: 'rabbit',
});
await deny('anonymous cannot read metadata', `${room}/meta`);
await deny('cannot join a nonexistent room', `${room}/members/${bob}`, {
  uid: bob,
  method: 'PUT',
  body: true,
});
await deny('cannot claim another owner', `${room}/meta`, { uid: bob, method: 'PUT', body: meta });
await allow('host creates room', `${room}/meta`, { uid: alice, method: 'PUT', body: meta });
await allow('host safely retries identical create', `${room}/meta`, {
  uid: alice,
  method: 'PUT',
  body: meta,
});
await deny('creator metadata immutable', `${room}/meta`, {
  uid: alice,
  method: 'PATCH',
  body: { name: 'changed' },
});
await deny('metadata cannot be deleted', `${room}/meta`, { uid: alice, method: 'DELETE' });
await allow('authenticated invitation lookup', `${room}/meta`, { uid: bob });
await deny('cannot enumerate all rooms', 'towns', { uid: bob });
await deny('cannot read member data before join', `${room}/players`, { uid: bob });
for (const uid of [alice, bob])
  await allow('join self', `${room}/members/${uid}`, { uid, method: 'PUT', body: true });
await deny('cannot join for somebody else', `${room}/members/${eve}`, {
  uid: bob,
  method: 'PUT',
  body: true,
});
await allow('write own player', `${room}/players/${bob}`, {
  uid: bob,
  method: 'PUT',
  body: player(bob),
});
for (const [species, coat] of [
  ['girl', 'dress'],
  ['girl', 'pinafore'],
  ['robot', 'varsity'],
  ['human', 'tux'],
  ['rabbit', 'cape'],
]) {
  await allow('write ' + species + ' ' + coat, `${room}/players/${bob}`, {
    uid: bob,
    method: 'PATCH',
    body: { species, coat },
  });
}
await deny('reject unknown character model', `${room}/players/${bob}/species`, {
  uid: bob,
  method: 'PUT',
  body: 'invalid',
});
await allow('read fellow players', `${room}/players`, { uid: alice });
await deny('cannot write another player', `${room}/players/${bob}/x`, {
  uid: alice,
  method: 'PUT',
  body: 0.4,
});
await deny('cannot write invalid coordinates', `${room}/players/${bob}/x`, {
  uid: bob,
  method: 'PUT',
  body: 7,
});
await deny('cannot add hidden player fields', `${room}/players/${bob}/admin`, {
  uid: bob,
  method: 'PUT',
  body: true,
});
await deny('cannot enter church without a slot', `${room}/players/${bob}`, {
  uid: bob,
  method: 'PATCH',
  body: { area: 'church', churchSlot: 0 },
});
await allow('reserve capacity slot', `${room}/churchSlots/0`, {
  uid: bob,
  method: 'PUT',
  body: bob,
});
await deny('capacity slot cannot be stolen', `${room}/churchSlots/0`, {
  uid: alice,
  method: 'PUT',
  body: alice,
});
await deny('capacity limited to slots 0..29', `${room}/churchSlots/30`, {
  uid: alice,
  method: 'PUT',
  body: alice,
});
await allow('enter with owned slot', `${room}/players/${bob}`, {
  uid: bob,
  method: 'PATCH',
  body: { area: 'church', churchSlot: 0 },
});
await allow('claim a seat', `${room}/seats/2`, { uid: bob, method: 'PUT', body: bob });
await allow('sit in claimed seat', `${room}/players/${bob}/seat`, {
  uid: bob,
  method: 'PUT',
  body: 2,
});
await deny('seat cannot be stolen', `${room}/seats/2`, { uid: alice, method: 'PUT', body: alice });
await deny('seat cannot be released by others', `${room}/seats/2`, {
  uid: alice,
  method: 'DELETE',
});
await deny('invalid seat rejected', `${room}/seats/99`, { uid: bob, method: 'PUT', body: bob });
await allow('stand', `${room}/players/${bob}/seat`, { uid: bob, method: 'DELETE' });
await allow('release own seat', `${room}/seats/2`, { uid: bob, method: 'DELETE' });
await allow('presence connect', `${room}/presence/${bob}/connection1`, {
  uid: bob,
  method: 'PUT',
  body: true,
});
await deny('presence cannot impersonate', `${room}/presence/${alice}/connection1`, {
  uid: bob,
  method: 'PUT',
  body: true,
});
await allow('presence disconnect', `${room}/presence/${bob}/connection1`, {
  uid: bob,
  method: 'DELETE',
});
const chat = {
  id: 'message1',
  playerId: bob,
  name: '마을 친구',
  text: '성탄을 축하해요!',
  time: now,
};
await allow('append chat', `${room}/chat/message1`, { uid: bob, method: 'PUT', body: chat });
await deny('chat sender immutable', `${room}/chat/message1/text`, {
  uid: bob,
  method: 'PUT',
  body: 'replacement',
});
await deny('chat cannot impersonate', `${room}/chat/message2`, {
  uid: alice,
  method: 'PUT',
  body: { ...chat, id: 'message2' },
});
await deny('chat text bounded', `${room}/chat/message3`, {
  uid: bob,
  method: 'PUT',
  body: { ...chat, id: 'message3', text: 'x'.repeat(161) },
});
const round = {
  id: 'round1',
  gameId: 'gifts',
  startedAt: now,
  members: [alice, bob],
  memberIds: { [alice]: true, [bob]: true },
};
await deny('guests cannot start a round', `${room}/controlV4`, {
  uid: bob,
  method: 'PUT',
  body: { round },
});
await allow('host starts round', `${room}/controlV4`, {
  uid: alice,
  method: 'PUT',
  body: { round },
});
await allow('member finishes own result', `${room}/finished/round1/${bob}`, {
  uid: bob,
  method: 'PUT',
  body: true,
});
await deny('cannot finish for another user', `${room}/finished/round1/${alice}`, {
  uid: bob,
  method: 'PUT',
  body: true,
});
await allow('late participant joins', `${room}/members/${eve}`, {
  uid: eve,
  method: 'PUT',
  body: true,
});
await deny('late participant cannot finish existing round', `${room}/finished/round1/${eve}`, {
  uid: eve,
  method: 'PUT',
  body: true,
});
await deny('wrong round result rejected', `${room}/finished/other-round/${bob}`, {
  uid: bob,
  method: 'PUT',
  body: true,
});
const score = {
  id: bob,
  name: '마을 친구',
  color: '#B95756',
  rounds: 1,
  total: 100,
  games: {
    gifts: {
      score: 100,
      rawScore: 11400,
      seconds: 27.2,
      roundId: 'round1',
      at: now,
      rulesVersion: 2,
    },
  },
  completed: { round1: true },
};
await allow('own bounded record saved', `${room}/records/${bob}`, {
  uid: bob,
  method: 'PUT',
  body: score,
});
const upgraded = {
  ...score,
  games: { gifts: { ...score.games.gifts, rawScore: 8200, score: 82, rulesVersion: 3 } },
  previousGames: { gifts: score.games.gifts },
  total: 82,
  latest: {
    ...score.games.gifts,
    rawScore: 8200,
    score: 82,
    gameId: 'gifts',
    rulesVersion: 3,
    improved: true,
  },
};
await allow('v3 upgrades a v2 record and archives the old rules', `${room}/records/${bob}`, {
  uid: bob,
  method: 'PUT',
  body: upgraded,
});
await deny('old v2 client cannot replace v3 with a larger raw score', `${room}/records/${bob}`, {
  uid: bob,
  method: 'PUT',
  body: { ...score, games: { gifts: { ...score.games.gifts, rawScore: 999999 } } },
});
const unversioned = { ...score.games.gifts };
delete unversioned.rulesVersion;
await deny('unversioned client cannot replace v3', `${room}/records/${bob}/games/gifts`, {
  uid: bob,
  method: 'PUT',
  body: unversioned,
});
for (const version of [0, 2, 2.5, 5])
  await deny(
    `invalid or lower rules version ${version} rejected`,
    `${room}/records/${bob}/games/gifts/rulesVersion`,
    {
      uid: bob,
      method: 'PUT',
      body: version,
    },
  );
await deny(
  'retired race is read only even in previous records',
  `${room}/records/${bob}/previousGames/race`,
  {
    uid: bob,
    method: 'PUT',
    body: { ...score.games.gifts, rulesVersion: 1 },
  },
);
assert.equal(gameIds.length, 3);
const allGames = Object.fromEntries(
  gameIds.map((gameId) => [
    gameId,
    {
      ...score.games.gifts,
      rawScore: ARCADE_SCORE_TARGETS[gameId],
      ...(gameId === 'tower'
        ? { rulesVersion: 1, floors: 35 }
        : { rulesVersion: gameId === 'gifts' ? 4 : 5 }),
    },
  ]),
);
await allow(
  'all three games including star distance save with total 300',
  `${room}/records/${bob}`,
  {
    uid: bob,
    method: 'PUT',
    body: { ...upgraded, total: 300, games: allGames },
  },
);
await deny('total above three-game cap rejected', `${room}/records/${bob}/total`, {
  uid: bob,
  method: 'PUT',
  body: 301,
});
await deny('another record cannot be changed', `${room}/records/${bob}/total`, {
  uid: alice,
  method: 'PUT',
  body: 3,
});
await deny('invalid mastery rejected', `${room}/records/${bob}/games/gifts/score`, {
  uid: bob,
  method: 'PUT',
  body: 500,
});
await deny('unknown game rejected', `${room}/records/${bob}/games/unknown`, {
  uid: bob,
  method: 'PUT',
  body: score.games.gifts,
});
await deny('whole-room overwrite denied', room, { uid: alice, method: 'PUT', body: { meta } });
await deny('cross-room read denied', 'towns/CT-WXYZ-6789/players', { uid: bob });
await allow('host ends round', `${room}/controlV4/round`, { uid: alice, method: 'DELETE' });
await deny('finished round cannot accept new result', `${room}/finished/round1/${alice}`, {
  uid: alice,
  method: 'PUT',
  body: true,
});
await allow('host can start the star flight event', `${room}/controlV4/round`, {
  uid: alice,
  method: 'PUT',
  body: { ...round, id: 'star-round', gameId: 'starlight' },
});
await allow('player can independently attempt star flight', `${room}/players/${bob}/attempt`, {
  uid: bob,
  method: 'PUT',
  body: { id: 'star-attempt', gameId: 'starlight', startedAt: now, finished: false },
});
await allow('star flight presence accepted', `${room}/players/${bob}/game`, {
  uid: bob,
  method: 'PUT',
  body: { id: 'starlight', roundId: 'star-attempt', x: 0.5, y: 0.5, progress: 12345 },
});
await allow('three-game ceremony total accepted', `${room}/controlV4/finalResults`, {
  uid: alice,
  method: 'PUT',
  body: { edition: 4, time: now, scores: [{ id: bob, name: '마을 친구', total: 300, rounds: 4 }] },
});
await deny(
  'negative points denied for active games',
  `${room}/records/${bob}/games/starlight/rawScore`,
  { uid: bob, method: 'PUT', body: -1 },
);
await deny(
  'v4 client cannot overwrite v5 even with more points',
  `${room}/records/${bob}/games/starlight`,
  { uid: bob, method: 'PUT', body: { ...allGames.starlight, rawScore: 12000, rulesVersion: 4 } },
);
await deny(
  'retired role not accepted on an official round',
  `${room}/controlV4/round/roles/${bob}`,
  {
    uid: alice,
    method: 'PUT',
    body: 'soldier',
  },
);
await deny('excess tower floors rejected', `${room}/records/${bob}/games/tower/floors`, {
  uid: bob,
  method: 'PUT',
  body: 51,
});
await deny('retired game cannot start', `${room}/controlV4/round`, {
  uid: alice,
  method: 'PUT',
  body: { ...round, gameId: 'bells' },
});
await deny('retired game cannot create a record', `${room}/records/${bob}/games/bells`, {
  uid: bob,
  method: 'PUT',
  body: score.games.gifts,
});
await allow('old record fixture', `${room}/records/${bob}/games/bells`, {
  admin: true,
  method: 'PUT',
  body: score.games.gifts,
});
await allow('new client keeps old entries unchanged', `${room}/records/${bob}`, {
  uid: bob,
  method: 'PUT',
  body: { ...upgraded, total: 300, games: { ...allGames, bells: score.games.gifts } },
});
await deny('retired game cannot change a record', `${room}/records/${bob}/games/bells/score`, {
  uid: bob,
  method: 'PUT',
  body: 55,
});
const own = `${room}/records/${bob}`;
const archived = { ...score.games.gifts, rulesVersion: 5 };
const raceFixture = {
  ...upgraded,
  total: 400,
  latest: { ...upgraded.latest, gameId: 'race', rulesVersion: 5 },
  games: { ...allGames, race: archived },
  previousGames: { race: { ...archived, rulesVersion: 3 } },
};
await allow('install fourth-game results from the previous edition', own, {
  admin: true,
  method: 'PUT',
  body: raceFixture,
});
await allow('edit name with frozen 400-point record', own + '/name', {
  uid: bob,
  method: 'PUT',
  body: '새 이름',
});
for (const branch of ['games', 'previousGames']) {
  await deny('race record immutable on ' + branch, own + '/' + branch + '/race/score', {
    uid: bob,
    method: 'PUT',
    body: 90,
  });
  await deny('race cannot be deleted on ' + branch, own + '/' + branch + '/race', {
    uid: bob,
    method: 'DELETE',
  });
  await deny('parent cannot be deleted on ' + branch, own + '/' + branch, {
    uid: bob,
    method: 'DELETE',
  });
}
await deny('cannot erase old records by replacing parent', own, {
  uid: bob,
  method: 'PUT',
  body: { ...upgraded, total: 300, games: allGames },
});
await deny('cannot delete a record including its archives', own, { uid: bob, method: 'DELETE' });
await allow('new results preserve old race and calculate three-game total', own, {
  uid: bob,
  method: 'PUT',
  body: { ...raceFixture, latest: upgraded.latest, total: 300 },
});
await deny('tampered sum below cap rejected', own + '/total', {
  uid: bob,
  method: 'PUT',
  body: 299,
});
await deny('cannot create new race', room + '/controlV4/round', {
  uid: alice,
  method: 'PUT',
  body: { ...round, gameId: 'race' },
});
await deny('archived ceremony cannot be overwritten by host', room + '/control/finalResults', {
  uid: alice,
  method: 'PUT',
  body: { edition: 3 },
});
await deny('guest cannot pause chat', room + '/controlV4/chatPaused', {
  uid: bob,
  method: 'PUT',
  body: true,
});
await allow('host pauses chat', room + '/controlV4/chatPaused', {
  uid: alice,
  method: 'PUT',
  body: true,
});
await deny('paused guest cannot send chat', room + '/chat/paused', {
  uid: bob,
  method: 'PUT',
  body: { ...chat, id: 'paused' },
});
await allow('host closes event', room + '/controlV4', {
  uid: alice,
  method: 'PUT',
  body: { closed: true },
});
await deny('closed event blocks new guests', room + '/members/late', {
  uid: 'late',
  method: 'PUT',
  body: true,
});
await deny('closed event blocks new attempts', own, { uid: bob, method: 'PUT', body: upgraded });
console.log(`Firebase emulator: ${passed} permission and schema assertions passed.`);
