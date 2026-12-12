import assert from 'node:assert/strict';
import test from 'node:test';
import { freshState, newPlayer, applyAction, visibleState } from '../dist/room-core.js';
import {
  branchAt,
  isTreeBranch,
  openBranch,
  treeAnchor,
  treeOrnamentPoint,
  TREE_LABELS,
  TREE_COLORS,
} from '../dist/tree-layout.js';

test('the editor and plaza use the same front elevation, including tips and outer branches', () => {
  for (let i = 0; i <= 40; i++) {
    for (let j = -20; j <= 20; j++) {
      const t = i / 40;
      const x = ((0.42 + t * 1.82) * j) / 20;
      const y = 7.17 - t * 6.05;
      const p = branchAt(x, y);
      assert.ok(p && isTreeBranch(p.x, p.y));
      const a = treeAnchor(p);
      assert.ok(Math.abs(a.x - x) < 0.008);
      assert.ok(Math.abs(a.y - y) < 0.001);
      assert.ok(a.z > 0);
    }
  }
  assert.equal(branchAt(3, 2), null);
  assert.equal(branchAt(0, 8.2), null);
  assert.equal(branchAt(NaN, NaN), null);
});
test('lightly occupied branches avoid covering other players and preserve all twelve designs', () => {
  const state = freshState();
  const id = 'abc123000000000000000000';
  state.players.push(newPlayer(id, { name: '눈꽃' }, 1000));
  const types = Object.keys(TREE_LABELS);
  assert.equal(types.length, 12);
  assert.equal(TREE_COLORS.length, 8);
  for (const [i, type] of types.entries()) {
    const chosen = openBranch(state.ornaments);
    const a = treeAnchor(chosen);
    for (const item of state.ornaments) {
      const b = treeAnchor(item);
      assert.ok(Math.hypot(b.x - a.x, b.y - a.y) >= 0.64);
    }
    const payload = { type, color: TREE_COLORS[i % 8][0], ...chosen };
    applyAction(state, id, 'ornament', payload, 2000 + 500 * i);
  }
  const snapshot = JSON.parse(JSON.stringify(visibleState(state)));
  assert.deepEqual(
    snapshot.ornaments.map((o) => o.type),
    types,
  );
  assert.deepEqual(snapshot.ornaments.map(treeAnchor), state.ornaments.map(treeAnchor));
  const occupied = treeOrnamentPoint(snapshot.ornaments[0]);
  assert.notDeepEqual(openBranch(snapshot.ornaments, occupied), occupied);
  assert.throws(() => applyAction(state, id, 'ornament', { type: 'constructor' }, 9500));
});
test('ornaments stored before exact placement stay on a deterministic, visible branch', () => {
  for (let i = 0; i < 120; i++) {
    const original = { id: 'legacy' + i, type: 'ball' };
    const point = treeOrnamentPoint(original);
    const a = treeAnchor(original);
    assert.deepEqual(a, treeAnchor(point));
    assert.ok(isTreeBranch(point.x, point.y));
    assert.ok(a.z > 0);
  }
});
