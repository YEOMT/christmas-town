import test from "node:test";
import assert from "node:assert/strict";
import {
  freshState,
  newPlayer,
  applyAction,
  visibleState,
} from "../dist/room-core.js";
import { isTreeBranch, treeOrnamentPoint } from "../dist/tree-layout.js";
function room() {
  const state = freshState();
  state.players.push(
    newPlayer("abc123000000000000000000", { name: "별 친구" }, 1000),
  );
  return state;
}
test("fresh room has a bare tree; exact ornament positions survive state serialization", () => {
  const state = room();
  assert.equal(state.ornaments.length, 0);
  const positions = [
    { x: 0.668, y: 0.2 },
    { x: 0.63, y: 0.48 },
  ];
  positions.forEach((p, i) =>
    applyAction(
      state,
      state.players[0].id,
      "ornament",
      { type: i ? "heart" : "star", color: "#F2C86A", ...p },
      2000 + i * 1000,
    ),
  );
  const reload = JSON.parse(JSON.stringify(visibleState(state)));
  assert.deepEqual(reload.ornaments.map(treeOrnamentPoint), positions);
  assert.equal(reload.ornaments[0].by, "별 친구");
  assert.notEqual(reload.ornaments[0].id, reload.ornaments[1].id);
});
test("outside-tree, malformed, and half-specified positions never change the tree", () => {
  const state = room();
  for (const p of [
    { x: 0, y: 0 },
    { x: 0.668, y: 0.8 },
    { x: 0.6, y: 0.15 },
    { x: 0.668 },
    { y: 0.3 },
    { x: "0.668", y: 0.3 },
    { x: NaN, y: 0.3 },
    { x: Infinity, y: 0.3 },
  ]) {
    assert.throws(
      () =>
        applyAction(
          state,
          state.players[0].id,
          "ornament",
          { type: "star", color: "#ff0000", ...p },
          2000,
        ),
      /가지/,
    );
  }
  assert.equal(state.ornaments.length, 0);
});
test("legacy ornaments remain deterministic, visibly on branches, after reload", () => {
  const state = room();
  applyAction(
    state,
    state.players[0].id,
    "ornament",
    { type: "bell", color: "#ff0000" },
    2000,
  );
  const ornament = state.ornaments[0],
    before = treeOrnamentPoint(ornament);
  assert.ok(isTreeBranch(before.x, before.y));
  assert.deepEqual(
    treeOrnamentPoint(JSON.parse(JSON.stringify(ornament)), 119),
    before,
  );
});
test("invalid shape is rejected and rapid duplicate taps do not add a second ornament", () => {
  const state = room(),
    id = state.players[0].id;
  assert.throws(() =>
    applyAction(state, id, "ornament", { type: "unknown" }, 2000),
  );
  applyAction(state, id, "ornament", { type: "ball", x: 0.668, y: 0.3 }, 2000);
  assert.throws(() =>
    applyAction(state, id, "ornament", { type: "ball", x: 0.66, y: 0.4 }, 2100),
  );
  assert.equal(state.ornaments.length, 1);
});
