import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanctuaryPath,
  isSanctuaryFloor,
  isClearSanctuaryPath,
  SANCTUARY_EXHIBITS,
  SANCTUARY_SPEED,
} from '../dist/sanctuary-nav.js';
import { SANCTUARY_ENTRY, SANCTUARY_PEWS, SANCTUARY_SEATS } from '../dist/sanctuary-layout.js';
import { RIBBON_LOCATIONS } from '../dist/ribbon-locations.js';

function verifyRoute(origin, target) {
  assert.ok(isSanctuaryFloor(target.x, target.y), 'destination must be walkable');
  const path = sanctuaryPath(origin, target);
  let current = origin;
  for (const step of path) {
    assert.ok(isClearSanctuaryPath(current, step), 'route must avoid every bench and table');
    current = step;
  }
  assert.deepEqual(current, target);
}

test('church route from the entrance reaches each display, instrument and note without retired interactions', () => {
  const notes = RIBBON_LOCATIONS.filter((s) => s.area === 'church');
  assert.equal(notes.length, 3);
  assert.equal(SANCTUARY_EXHIBITS.filter((s) => s.type === 'instrument').length, 4);
  assert.ok(!SANCTUARY_EXHIBITS.some((s) => s.type === 'candle'));
  for (const { at } of [...SANCTUARY_EXHIBITS, ...notes]) {
    verifyRoute(SANCTUARY_ENTRY, at);
    verifyRoute(at, SANCTUARY_ENTRY);
  }
});
test('all 30 seat IDs and standing positions are reachable on both sides', () => {
  assert.equal(SANCTUARY_SEATS.length, 30);
  for (const [index, place] of SANCTUARY_SEATS.entries()) {
    assert.equal(place.id, index);
    assert.ok(!isSanctuaryFloor(place.x, place.y));
    const stand = { x: place.standX, y: place.standY };
    verifyRoute(SANCTUARY_ENTRY, stand);
    verifyRoute(stand, SANCTUARY_ENTRY);
  }
  for (const pew of SANCTUARY_PEWS) {
    const start = { x: pew.x, y: pew.y - 0.034 },
      end = { x: pew.x, y: pew.y + 0.02 };
    assert.ok(!isClearSanctuaryPath(start, end));
    verifyRoute(start, end);
  }
});
test('the central aisle reaches the pulpit directly in four to six seconds', () => {
  const { at } = SANCTUARY_EXHIBITS.find((s) => s.type === 'pulpit');
  assert.deepEqual(sanctuaryPath(SANCTUARY_ENTRY, at), [at]);
  const time = (SANCTUARY_ENTRY.y - at.y) / SANCTUARY_SPEED;
  assert.ok(time >= 4 && time <= 6);
});
