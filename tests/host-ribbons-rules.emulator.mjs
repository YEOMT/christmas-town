// Local emulator only. This namespace contains no actual event records.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9017';
if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host)) throw Error('Use a local emulator only.');
const namespace = 'demo-christmas-town-host-ribbon-permissions',
  base = 'towns/CT-TEST-5678';
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
const token = (uid) =>
  `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: `https://securetoken.google.com/${namespace}`, aud: namespace, sub: uid, user_id: uid, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600, auth_time: Math.floor(Date.now() / 1000), firebase: { sign_in_provider: 'anonymous', identities: {} } })}.`;
let checks = 0;
async function check(
  label,
  allowed,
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
  assert.equal(response.status, allowed ? 200 : 401, label + ': ' + (await response.text()));
  checks++;
}
await check('reset isolated test namespace', true, '', { admin: true, body: null });
await check('install current rules', true, '.settings/rules', {
  admin: true,
  body: JSON.parse(await readFile(new URL('../database.rules.json', import.meta.url), 'utf8')),
});
await check('create room', true, base + '/meta', {
  uid: 'host',
  body: { creatorId: 'host', name: '성탄 모임', createdAt: Date.now() },
});
for (const uid of ['host', 'guest'])
  await check('join ' + uid, true, base + '/members/' + uid, { uid, body: true });
const player = {
  id: 'guest',
  name: '친구',
  joinedAt: Date.now(),
  x: 0.5,
  y: 0.85,
  area: 'plaza',
  direction: 'front',
};
await check('own player', true, base + '/players/guest', { uid: 'guest', body: player });
const ticket = {
  ticketId: 'guest:snow-lamp',
  number: 'guest:snow-lamp',
  ownerId: 'guest',
  location: 'snow-lamp',
  name: '친구',
  earnedAt: Date.now(),
};
await check('far away ribbon denied', false, base + '/ribbons/guest/snow-lamp', {
  uid: 'guest',
  body: ticket,
});
await check('near ribbon movement', true, base + '/players/guest', {
  uid: 'guest',
  body: { ...player, x: 0.105, y: 0.831 },
});
await check('wrong owner denied', false, base + '/ribbons/host/snow-lamp', {
  uid: 'guest',
  body: { ...ticket, ownerId: 'host', ticketId: 'host:snow-lamp', number: 'host:snow-lamp' },
});
await check('invented location denied', false, base + '/ribbons/guest/made-up', {
  uid: 'guest',
  body: { ...ticket, location: 'made-up' },
});
await check('forged ticket number denied', false, base + '/ribbons/guest/snow-lamp', {
  uid: 'guest',
  body: { ...ticket, number: '0001' },
});
await check('forged display name denied', false, base + '/ribbons/guest/snow-lamp', {
  uid: 'guest',
  body: { ...ticket, name: '다른 이름' },
});
await check('near own unique ticket', true, base + '/ribbons/guest/snow-lamp', {
  uid: 'guest',
  body: ticket,
});
await check('ticket cannot be changed', false, base + '/ribbons/guest/snow-lamp', {
  uid: 'guest',
  body: { ...ticket, earnedAt: Date.now() + 100 },
});
await check('ticket cannot be deleted', false, base + '/ribbons/guest/snow-lamp', {
  uid: 'guest',
  body: null,
});
await check('member reads raffle tickets', true, base + '/ribbons', { uid: 'host' });
await check('outsider cannot read raffle tickets', false, base + '/ribbons', { uid: 'outsider' });
const cafeTicket = {
  ...ticket,
  ticketId: 'guest:cafe-book',
  number: 'guest:cafe-book',
  location: 'cafe-book',
};
await check('matching coordinates in wrong area', true, base + '/players/guest', {
  uid: 'guest',
  body: { ...player, x: 0.786, y: 0.696 },
});
await check('wrong area cannot collect cafe ticket', false, base + '/ribbons/guest/cafe-book', {
  uid: 'guest',
  body: cafeTicket,
});
await check('cafe player area supported', true, base + '/players/guest', {
  uid: 'guest',
  body: { ...player, x: 0.786, y: 0.696, area: 'cafe' },
});
await check('cafe ribbon accepted', true, base + '/ribbons/guest/cafe-book', {
  uid: 'guest',
  body: cafeTicket,
});
const travel = {
  id: 'a'.repeat(24),
  area: 'cafe',
  issuedAt: Date.now(),
  memberIds: { host: true, guest: true },
};
travel.expiresAt = travel.issuedAt + 30000;
await check('guest cannot move everyone', false, base + '/control/travel', {
  uid: 'guest',
  body: travel,
});
await check('host moves everyone', true, base + '/control/travel', { uid: 'host', body: travel });
await check('unregistered travel destination denied', false, base + '/control/travel', {
  uid: 'host',
  body: { ...travel, area: 'private' },
});
const round = {
  id: 'b'.repeat(24),
  gameId: 'tower',
  startedAt: Date.now(),
  members: ['host', 'guest'],
  memberIds: { host: true, guest: true },
  forced: true,
  durationSeconds: 15,
};
round.startsAt = round.startedAt + 4000;
round.endsAt = round.startsAt + 15000;
await check('guest cannot start official round', false, base + '/control/round', {
  uid: 'guest',
  body: round,
});
await check('host starts timed official round', true, base + '/control/round', {
  uid: 'host',
  body: round,
});
await check('inconsistent official deadline denied', false, base + '/control/round', {
  uid: 'host',
  body: { ...round, endsAt: round.endsAt + 1 },
});
await check(
  'official finish before start denied',
  false,
  base + '/finished/' + round.id + '/guest',
  { uid: 'guest', body: true },
);
const live = { ...round, startedAt: Date.now() - 6000 };
live.startsAt = live.startedAt + 4000;
live.endsAt = live.startsAt + 15000;
await check('live fixture', true, base + '/control/round', { admin: true, body: live });
await check('participant finishes within round', true, base + '/finished/' + live.id + '/guest', {
  uid: 'guest',
  body: true,
});
const late = { ...live, id: 'c'.repeat(24), startedAt: Date.now() - 50000 };
late.startsAt = late.startedAt + 4000;
late.endsAt = late.startsAt + 15000;
await check('expired fixture', true, base + '/control/round', { admin: true, body: late });
await check('late finish beyond grace denied', false, base + '/finished/' + late.id + '/guest', {
  uid: 'guest',
  body: true,
});
const record = {
  id: 'guest',
  name: '친구',
  color: '#ffffff',
  rounds: 1,
  total: 50,
  latest: {
    gameId: 'tower',
    roundId: late.id,
    score: 50,
    seconds: 15,
    at: Date.now(),
    improved: true,
  },
  completed: { [late.id]: true },
};
await check('late official score write denied', false, base + '/records/guest', {
  uid: 'guest',
  body: record,
});
console.log(
  `Host/ribbon database rules: ${checks} permission, timing and immutable collection assertions passed.`,
);
