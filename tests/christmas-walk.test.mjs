import test from 'node:test';
import assert from 'node:assert/strict';
import {
  START,
  WIDTH,
  HEIGHT,
  clear,
  route,
  pixels,
  canWalk,
  spots,
  travelStops,
} from '../dist/winter-map.js';
import { PLAZA_ENTRY } from '../dist/room-core.js';
import { RIBBON_LOCATIONS } from '../dist/ribbon-locations.js';
import { CHRISTMAS_VERSES as verses } from '../dist/christmas-verses.js';
import { NATIVITY_TEXTS } from '../dist/nativity-texts.js';
import { GAMES } from '../dist/games.js';
import { readFile, access } from 'node:fs/promises';

test('All twelve Christmas readings are distinct and cover the actual trail in story order', () => {
  assert.deepEqual(
    verses.map((v) => v.ref),
    [
      '이사야 7:14',
      '이사야 9:2',
      '이사야 9:6',
      '이사야 11:1',
      '예레미야 23:5',
      '미가 5:2',
      '마태복음 1:21',
      '누가복음 2:7',
      '누가복음 2:11',
      '누가복음 2:14',
      '마태복음 2:11',
      '요한복음 1:14',
    ],
  );
  assert.equal(new Set(verses.map((v) => v.text)).size, 12);
  assert.deepEqual(verses.map((v) => v.id).sort(), RIBBON_LOCATIONS.map((v) => v.id).sort());
  assert.deepEqual(
    verses.filter((v) => !v.url).map((v) => v.text),
    [...NATIVITY_TEXTS],
  );
  verses.forEach((v, i) => {
    assert.equal(v.chapter, i < 6 ? '오실 예수님' : '오신 예수님');
    assert.ok(v.location && v.reflection && v.text && v.credit);
    if (v.url) assert.match(v.url, /^https:\/\/ebible.org\/engwebp\/[A-Z0-9]+\.htm#V\d+$/);
  });
});
test('Only the four featured games have stations, score entries and playable icons', async () => {
  const ids = GAMES.map((g) => g.id);
  assert.deepEqual(ids, ['starlight', 'race', 'tower', 'gifts']);
  for (const g of GAMES) {
    assert.equal(spots.filter((s) => s[0] === g.id && s[1] === g.title).length, 1);
    await access(new URL('../dist/' + g.image, import.meta.url));
  }
  for (const path of ['app.js', 'index.html', 'room-entry.js', 'village.js', 'winter-map.js']) {
    const body = await readFile(new URL('../dist/' + path, import.meta.url), 'utf8');
    assert.doesNotMatch(body, /경품권|선물 추첨|합심 썰매|협동 말씀 여정|별빛 언덕/);
  }
});
function verifyPath(from, to) {
  const path = route(from, to);
  assert.ok(path.length, 'no path to ' + JSON.stringify(to));
  let start = from;
  for (const pt of path) {
    assert.ok(clear(pt.x, pt.y));
    assert.ok(canWalk(start, pt));
    start = pt;
  }
  assert.deepEqual(path.at(-1), to);
  return path;
}
test('Square, tree back, village games, exterior notes and every landmark are reachable in both directions', () => {
  assert.deepEqual(START, PLAZA_ENTRY);
  const targets = [
    ...spots.map(([, , , , , , x, y]) => ({ x, y })),
    ...travelStops.map(([, , x, y]) => ({ x, y })),
    ...RIBBON_LOCATIONS.filter((n) => n.area === 'plaza').map((n) => pixels(n.at)),
    { x: 1960, y: 1000 },
  ];
  for (const target of targets) {
    assert.ok(clear(target.x, target.y), 'invalid landing ' + JSON.stringify(target));
    verifyPath(pixels(START), target);
    verifyPath(target, pixels(START));
  }
});
test('The brook blocks walking across the water and routes over the bridge', () => {
  const left = { x: 1537, y: 1998 },
    right = { x: 2115, y: 1998 };
  assert.equal(canWalk(left, right), false);
  const path = verifyPath(left, right);
  assert.ok(path.some((p) => p.y >= 1797 && p.y <= 1910));
  assert.ok(clear(1800, 1842));
  assert.equal(clear(1380, 1097), false);
  assert.equal(clear(WIDTH, HEIGHT), false);
});
