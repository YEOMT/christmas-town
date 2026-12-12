import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  BUILD_ID,
  PROTOCOL_VERSION,
  BACKEND,
  firebaseConfigured,
} from '../dist/firebase-config.js';
import {
  EVENT_ROOM,
  extractRoom,
  invitationURL,
  inviteTargets,
  makeEventCode,
} from '../dist/room-entry.js';
import { townBackend } from '../dist/town-net.js';
import { cleanText } from '../dist/room-core.js';

const room = 'CT-ABCD-2345';
test('QR preserves the public subpath and only a canonical room code', () => {
  const page = 'https://example.org/winter/index.html?mode=create&solo=1&token=unsafe#secret';
  assert.equal(invitationURL(page, room), 'https://example.org/winter/?room=' + room);
  assert.equal(extractRoom('abcd 2345'), room);
  assert.equal(extractRoom(page + '&room=invalid'), '');
  assert.equal(extractRoom('https://example.com/?room=' + room + '&room=' + room), '');
  assert.equal(extractRoom('anything', true), '');
  assert.equal(invitationURL(page, 'unknown'), '');
  for (let n = 0; n < 50; n++) assert.match(makeEventCode(), EVENT_ROOM);
});
test('QR excludes loopback, file, data, credentials and blob. Local server resolves an actual LAN choice', async () => {
  for (const address of [
    'http://localhost:3000/',
    'http://127.0.0.7/',
    'http://[::1]/',
    'http://0.0.0.0/',
    'file:///town.html',
    'https://user:secret@example.com/',
    'blob:https://example.org/fake',
    'data:text/html,x',
  ]) {
    assert.equal(invitationURL(address, room), '');
    assert.deepEqual((await inviteTargets(room, address, async () => [])).urls, []);
  }
  assert.deepEqual(
    await inviteTargets(room, 'http://localhost:3000/', async () => [
      'http://127.0.0.1:3000',
      'http://192.168.0.45:3000',
    ]),
    {
      urls: ['http://192.168.0.45:3000/?room=' + room],
      lan: true,
      reachable: true,
    },
  );
  assert.equal(townBackend('file:///town.html'), 'preview');
  assert.equal(townBackend('http://192.168.0.23:3000/'), 'server');
  if (BACKEND === 'auto') {
    assert.equal(
      townBackend('https://example.github.io/christmas-town/'),
      firebaseConfigured() ? 'firebase' : 'peer',
    );
    assert.equal(
      townBackend('https://github.io.example.org/'),
      firebaseConfigured() ? 'firebase' : 'server',
    );
  }
});
test('published app version check and local file use the same build and protocol', async () => {
  const build = JSON.parse(await readFile(new URL('../dist/town-build.json', import.meta.url)));
  assert.equal(build.protocol, PROTOCOL_VERSION);
  assert.equal(build.version, BUILD_ID);
});
test('new display names normalize Hangul and never split an emoji at the server limit', () => {
  assert.equal(cleanText('  ' + '한글'.normalize('NFD') + ' ', 16), '한글');
  assert.equal(cleanText('별'.repeat(15) + '🎄', 16), '별'.repeat(15));
  assert.equal(cleanText('🎄'.repeat(9), 16), '🎄'.repeat(8));
});
