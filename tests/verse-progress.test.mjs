import test from 'node:test';
import assert from 'node:assert/strict';
import { progress, reflection } from '../dist/verse-progress.js';
import { CHRISTMAS_VERSES as notes } from '../dist/christmas-verses.js';
test('John 1:14 can be first, read with others or re-opened without inflating progress', () => {
  const ribbons = { me: {}, friend: {} };
  function read(id, i) {
    const location = notes[i].id;
    ribbons[id][location] = { location, ownerId: id, earnedAt: Date.now() };
  }
  for (const i of [0, 4, 11]) read('friend', i);
  assert.equal(progress(ribbons, 'me').personal, 0);
  read('me', 11);
  read('me', 11);
  let p = progress(ribbons, 'me');
  assert.equal(p.caption, '내가 찾은 말씀 1/12 · 우리가 찾은 말씀 3/12');
  assert.doesNotMatch(reflection(notes[11], p.mine), /임마누엘/);
  assert.equal(progress(ribbons, 'me', true).caption, '내가 찾은 말씀 1/12');
  read('me', 0);
  p = progress(ribbons, 'me');
  assert.equal(reflection(notes[11], p.mine), notes[11].reflection);
  assert.equal(p.count, 3);
  assert.equal(p.personal, 2);
});
