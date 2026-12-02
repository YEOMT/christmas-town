// Explicitly local-only permission tests. Run with the Realtime Database emulator.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createParty } from '../dist/party-model.js';
import { hydrateParty } from '../dist/room-core.js';
const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9017';
if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host)) throw Error('Use a local emulator only.');
const namespace = 'demo-christmas-town-party-permissions',
  room = 'CT-ABCD-2345',
  base = `towns/${room}`;
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
const token = (uid) =>
  `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: `https://securetoken.google.com/${namespace}`, aud: namespace, sub: uid, user_id: uid, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600, auth_time: Math.floor(Date.now() / 1000), firebase: { sign_in_provider: 'anonymous', identities: {} } })}.`;
async function request(
  path,
  { uid, body, admin = false, method = body === undefined ? 'GET' : 'PUT' } = {},
) {
  const url = new URL(`http://${host}/${path}.json`);
  url.searchParams.set('ns', namespace);
  if (uid) url.searchParams.set('auth', token(uid));
  const response = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(admin ? { Authorization: 'Bearer owner' } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: response.status, text: await response.text() };
}
let checks = 0;
async function expect(label, allowed, path, options) {
  const result = await request(path, options);
  assert.equal(result.status, allowed ? 200 : 401, label + ': ' + result.text);
  checks++;
}
await expect('reset test namespace', true, '', { admin: true, body: null });
await expect('install rules', true, '.settings/rules', {
  admin: true,
  body: JSON.parse(await readFile(new URL('../database.rules.json', import.meta.url), 'utf8')),
});
await expect('host creates room', true, `${base}/meta`, {
  uid: 'host',
  body: { creatorId: 'host', name: '성탄 모임', createdAt: Date.now() },
});
for (const uid of ['host', 'guest', 'friend'])
  await expect('join ' + uid, true, `${base}/members/${uid}`, { uid, body: true });
const party = hydrateParty(
  createParty({ id: 'party-test', teams: [{ name: 'A' }, { name: 'B' }], seed: 7 }),
);
await expect('only host writes board', false, `${base}/party`, { uid: 'guest', body: party });
await expect('host creates board', true, `${base}/party`, { uid: 'host', body: party });
await expect('outsider cannot read board', false, `${base}/party`, { uid: 'outsider' });
const membership = { teamId: 'team-2', partyId: party.id, joinedAt: Date.now() };
await expect('own valid team join', true, `${base}/partyMembers/guest`, {
  uid: 'guest',
  body: membership,
});
await expect('no other user assignment', false, `${base}/partyMembers/host`, {
  uid: 'guest',
  body: membership,
});
await expect('no foreign party join', false, `${base}/partyMembers/guest`, {
  uid: 'guest',
  body: { ...membership, partyId: 'old' },
});
await expect('no nonexistent team join', false, `${base}/partyMembers/guest`, {
  uid: 'guest',
  body: { ...membership, teamId: 'team-6' },
});
party.phase = 'mini-playing';
party.mini = {
  id: 'party-test-mini-1',
  gameId: 'tower',
  seed: 1,
  results: {},
  representatives: {},
};
await expect('host opens mini', true, `${base}/party`, { uid: 'host', body: party });
await expect('active mini locks team', false, `${base}/partyMembers/guest`, {
  uid: 'guest',
  body: { ...membership, teamId: 'team-1' },
});
const result = {
  partyId: party.id,
  miniId: party.mini.id,
  gameId: 'tower',
  teamId: 'team-2',
  playerId: 'guest',
  rawScore: 7777,
  seconds: 15,
};
await expect('no wrong team submission', false, `${base}/partyResults/${party.mini.id}/team-1`, {
  uid: 'guest',
  body: { ...result, teamId: 'team-1' },
});
await expect('no old minigame submission', false, `${base}/partyResults/old-mini/team-2`, {
  uid: 'guest',
  body: { ...result, miniId: 'old-mini' },
});
await expect('own first team result', true, `${base}/partyResults/${party.mini.id}/team-2`, {
  uid: 'guest',
  body: result,
});
await expect('team results immutable', false, `${base}/partyResults/${party.mini.id}/team-2`, {
  uid: 'guest',
  body: { ...result, rawScore: 9999 },
});
const position = {
  teamId: 'shared',
  partyId: 'shared',
  x: 100,
  y: 100,
  direction: 'front',
  walking: false,
  updatedAt: Date.now(),
};
await expect('own shared movement', true, `${base}/questPlayers/guest`, {
  uid: 'guest',
  body: position,
});
await expect('no other player movement', false, `${base}/questPlayers/host`, {
  uid: 'guest',
  body: position,
});
await expect('no outside-map movement', false, `${base}/questPlayers/guest`, {
  uid: 'guest',
  body: { ...position, x: 3000 },
});
await expect('no other team movement', false, `${base}/questPlayers/guest`, {
  uid: 'guest',
  body: { ...position, teamId: 'team-1', partyId: party.id },
});
await expect('first quest leader', true, `${base}/questLeaders/shared`, {
  uid: 'guest',
  body: { playerId: 'guest', partyId: 'shared' },
});
await expect('guest presence', true, `${base}/presence/guest/session`, {
  uid: 'guest',
  body: true,
});
await expect('friend presence', true, `${base}/presence/friend/session`, {
  uid: 'friend',
  body: true,
});
await expect('friend enters before leader claim', true, `${base}/questPlayers/friend`, {
  uid: 'friend',
  body: position,
});
await expect('no leader takeover', false, `${base}/questLeaders/shared`, {
  uid: 'friend',
  body: { playerId: 'friend', partyId: 'shared' },
});
const progress = {
  partyId: 'shared',
  version: 1,
  collected: { 0: true },
  placed: {},
  readCount: 0,
  complete: false,
  revision: 1,
};
await expect('cannot collect from far away', false, `${base}/quests/shared`, {
  uid: 'guest',
  body: progress,
});
await expect('move near piece', true, `${base}/questPlayers/guest`, {
  uid: 'guest',
  body: { ...position, x: 310, y: 376 },
});
await expect('collect nearby piece', true, `${base}/quests/shared`, {
  uid: 'guest',
  body: progress,
});
await expect('cannot erase shared collected piece', false, `${base}/quests/shared`, {
  uid: 'guest',
  body: { ...progress, collected: {}, revision: 2 },
});
await expect('friend enters shared quest', true, `${base}/questPlayers/friend`, {
  uid: 'friend',
  body: position,
});
const ready = {
  ...progress,
  collected: { 0: true, 1: true, 2: true, 3: true, 4: true },
  placed: { 0: true, 1: true, 2: true, 3: true, 4: true },
  revision: 10,
};
await expect('reading fixture', true, `${base}/quests/shared`, { admin: true, body: ready });
await expect('nonleader cannot confirm reading', false, `${base}/quests/shared`, {
  uid: 'friend',
  body: { ...ready, readCount: 1, revision: 11 },
});
await expect('leader confirms first reading', true, `${base}/quests/shared`, {
  uid: 'guest',
  body: { ...ready, readCount: 1, revision: 11 },
});
await expect('leader cannot skip reading', false, `${base}/quests/shared`, {
  uid: 'guest',
  body: { ...ready, readCount: 3, revision: 12 },
});
await expect('member cannot write root state', false, base, {
  uid: 'guest',
  body: { party, quests: { shared: ready } },
});
await expect('leader exits quest', true, `${base}/questPlayers/guest`, {
  uid: 'guest',
  body: null,
});
await expect('remaining participant becomes leader', true, `${base}/questLeaders/shared`, {
  uid: 'friend',
  body: { playerId: 'friend', partyId: 'shared' },
});
await expect('replacement leader confirms next reading', true, `${base}/quests/shared`, {
  uid: 'friend',
  body: { ...ready, readCount: 2, revision: 12 },
});
party.mini = { ...party.mini, id: 'party-test-negative-tower', gameId: 'tower' };
await expect('host changes minigame fixture', true, `${base}/party`, { uid: 'host', body: party });
await expect(
  'other minigames cannot submit negative points',
  false,
  `${base}/partyResults/${party.mini.id}/team-2`,
  { uid: 'guest', body: { ...result, miniId: party.mini.id, gameId: 'tower', rawScore: -500 } },
);
party.mini = { ...party.mini, id: 'party-test-negative-snowball', gameId: 'snowball' };
await expect('host opens snowball fixture', true, `${base}/party`, { uid: 'host', body: party });
await expect(
  'snowball penalties may produce negative points',
  true,
  `${base}/partyResults/${party.mini.id}/team-2`,
  { uid: 'guest', body: { ...result, miniId: party.mini.id, gameId: 'snowball', rawScore: -500 } },
);
console.log(`Party/quest database rules: ${checks} authorization and state checks passed.`);
