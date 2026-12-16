import test from 'node:test';
import assert from 'node:assert/strict';
import { createController } from '../dist/scene-controller.js';
import {
  direct,
  distance,
  goals,
  planPath,
  spaces,
  walkable,
  statusLabel,
} from '../dist/scene-navigation.js';
import { SANCTUARY_SEATS } from '../dist/sanctuary-layout.js';
import { RIBBON_LOCATIONS } from '../dist/ribbon-locations.js';
import { arrivalSpot } from '../dist/arrival.js';
import { places } from '../dist/town-map.js';
import { clear, norm, festivalVenues } from '../dist/winter-map.js';

test('landmarks, games, seats and notes all have distinct ids and accessible approach points', () => {
  for (const [area, targets] of Object.entries(goals)) {
    const { start } = spaces[area];
    for (const [id, { at }] of targets) {
      const path = planPath(area, start, at);
      assert.ok(path.length, area + ' ' + id);
      let previous = start;
      for (const step of path) {
        assert.ok(direct(area, previous, step), area + ' blocked ' + id);
        previous = step;
      }
      assert.ok(distance(area, previous, at) < 1e-6, area + ' offset ' + id);
    }
  }
  assert.equal(statusLabel(goals.plaza.get('church')), '행복한제자교회로 이동 중');
  assert.equal(statusLabel(goals.plaza.get('gifts')), '예물 뽑기로 이동 중');
  assert.deepEqual(goals.plaza.get('tree').at, norm(1930, 1318));
  assert.ok(!clear(1930, 1220)); // The old stop is inside the lowest branches.
  assert.deepEqual(goals.plaza.get('gifts').at, norm(2250, 1390));
  assert.deepEqual(goals.plaza.get('ranking').at, norm(2630, 1370));
  assert.ok(clear(2100, 1230));
  assert.ok(!clear(2250, 1329));
  assert.ok(!clear(2630, 1280));
  assert.equal(goals.plaza.has('race'), false);
  for (const { id } of SANCTUARY_SEATS) assert.equal(goals.church.get('seat:' + id).value, id);
});

test('30 arrivals can disperse around the actual host without changing a solo start', () => {
  const { start } = spaces.plaza;
  const members = Array.from({ length: 30 }, (_, i) => ({
    ...start,
    id: 'player' + i,
    area: 'plaza',
    joinedAt: i,
  }));
  const host = members[0];
  assert.equal(arrivalSpot('plaza', host, [host]), null);
  const positions = members.map((me) => arrivalSpot('plaza', me, members));
  assert.equal(positions[0], null);
  positions[0] = start;
  assert.equal(new Set(positions.map((p) => p.x + ',' + p.y)).size, 30);
  for (let i = 0; i < positions.length; i++) {
    const at = positions[i];
    assert.ok(direct('plaza', start, at));
    Object.assign(members[i], at);
    if (i > 0) assert.equal(arrivalSpot('plaza', members[i], members), null);
  }
});
test('30 arrivals can disperse without walking on a pew or a café table', () => {
  for (const area of ['cafe', 'church']) {
    const { start } = spaces[area];
    const group = Array.from({ length: 30 }, (_, i) => ({ ...start, area, id: 'member' + i }));
    const slots = group.map((me) => arrivalSpot(area, me, group));
    assert.equal(new Set(slots.map((p) => p.x + ',' + p.y)).size, 30);
    for (const at of slots) {
      assert.deepEqual(walkable(area, at), at);
      const path = planPath(area, start, at);
      assert.deepEqual(path.at(-1), at);
      let previous = start;
      for (const p of path) {
        assert.ok(direct(area, previous, p));
        previous = p;
      }
    }
  }
});
test('both café tables block straight paths, but the avatar can walk around them', () => {
  const from = { x: 0.1, y: 0.8 },
    to = { x: 0.9, y: 0.81 };
  assert.equal(direct('cafe', from, to), false);
  const path = planPath('cafe', from, to);
  assert.ok(path.length > 1);
  let previous = from;
  for (const step of path) {
    assert.ok(direct('cafe', previous, step));
    previous = step;
  }
  assert.deepEqual(previous, to);
});

// Drive the actual pointer handlers and animation loop with a deterministic
// clock; only the view, room and browser surfaces are test doubles.
function fixture(t, area = 'plaza', mobile = false) {
  let nextFrame = 0,
    clock = 0,
    paused = false,
    gate = false,
    frame,
    target,
    panCount = 0;
  const callbacks = new Map();
  const doc = Object.assign(new EventTarget(), { hidden: false, body: {} }),
    win = new EventTarget();
  const canvas = Object.assign(new EventTarget(), {
    style: {},
    focus() {
      doc.activeElement = canvas;
    },
    getBoundingClientRect: () => ({ left: 7, top: 11 }),
    setPointerCapture() {},
  });
  doc.activeElement = doc.body;
  const changes = {
    requestAnimationFrame: (fn) => {
      callbacks.set(++nextFrame, fn);
      return nextFrame;
    },
    cancelAnimationFrame: (id) => callbacks.delete(id),
    window: win,
    document: doc,
  };
  let controller;
  t.after(() => controller.destroy());
  for (const [k, v] of Object.entries(changes)) {
    const original = globalThis[k];
    globalThis[k] = v;
    t.after(() => {
      if (original === undefined) delete globalThis[k];
      else globalThis[k] = original;
    });
  }
  const actions = [],
    messages = [],
    moves = [];
  const view = {
    pick(x, y) {
      assert.equal(x, 40);
      assert.equal(y, 50);
      return target;
    },
    draw(value) {
      frame = value;
    },
    pan() {
      panCount++;
    },
    center() {},
    destroy() {},
  };
  const me = { id: 'self', area, ...spaces[area].start };
  controller = createController(
    canvas,
    {
      touchMode: () => mobile,
      onAction: (g) => {
        view.near = g?.id;
      },
      profile: me,
      isJourneyOpen: () => gate,
      onInteract: (kind, value) => {
        if (kind !== 'region') actions.push({ kind, value });
      },
      onStatus: (label) => messages.push(label),
      onMove: (p) => moves.push(p),
      isPaused: () => paused,
    },
    area,
    view,
  );
  controller.setPosition(me);
  controller.setPlayers([me]);
  const ticks = (n = 1) => {
    for (let i = 0; i < n; i++) {
      clock += 50;
      const list = [...callbacks.values()];
      callbacks.clear();
      for (const fn of list) fn(clock);
    }
  };
  const pointer = (type, dx = 0, id = 1, pointerType = mobile ? 'touch' : 'mouse') => {
    canvas.dispatchEvent(
      Object.assign(new Event(type), {
        pointerType,
        clientX: 47 + dx,
        clientY: 61,
        pointerId: id,
        button: 0,
        isPrimary: id === 1,
      }),
    );
  };
  const tap = (choice) => {
    target = choice;
    pointer('pointerdown');
    pointer('pointerup');
  };
  ticks();
  return {
    area,
    controller,
    canvas,
    me,
    actions,
    messages,
    moves,
    ticks,
    pointer,
    tap,
    win,
    nearby: () => view.near,
    frame: () => frame,
    panCount: () => panCount,
    setGate: (open) => {
      gate = open;
    },
    pause: (v) => {
      paused = v;
    },
    target: (v) => {
      target = v;
    },
  };
}

test('a mouse click holds the original hit, pauses behind a menu and completes exactly once', (t) => {
  const f = fixture(t);
  f.target('church');
  f.pointer('pointerdown');
  f.ticks();
  assert.equal(f.frame().pressed, 'church');
  f.target('tree');
  f.pointer('pointerup', 5);
  f.pointer('lostpointercapture');
  assert.equal(f.messages[0], '행복한제자교회로 이동 중');
  f.ticks(8);
  const before = f.controller.getPoint();
  f.pause(true);
  f.ticks(90);
  assert.deepEqual(f.controller.getPoint(), before);
  assert.deepEqual(f.actions, []);
  f.pause(false);
  f.ticks(80);
  assert.deepEqual(f.actions, [{ kind: 'church', value: undefined }]);
  assert.equal(f.messages.at(-1), '');
  assert.deepEqual(f.controller.getPoint(), { x: 1400, y: 1218 });
});

test('drag returning to start, second finger, cancellation and focus loss never become taps', (t) => {
  const f = fixture(t);
  f.target('tree');
  for (const [kind, threshold] of [
    ['touch', 13],
    ['mouse', 7],
  ]) {
    f.pointer('pointerdown', 0, 1, kind);
    f.pointer('pointermove', threshold, 1, kind);
    f.pointer('pointermove', 0, 1, kind);
    f.pointer('pointerup', 0, 1, kind);
  }
  assert.equal(f.panCount(), 4);
  f.pointer('pointerdown');
  f.pointer('pointerdown', 0, 2);
  f.pointer('pointerup');
  f.pointer('pointerup', 0, 2);
  for (const type of ['lostpointercapture', 'pointercancel', 'blur']) {
    f.pointer('pointerdown');
    if (type === 'blur') f.win.dispatchEvent(new Event(type));
    else f.pointer(type);
    f.pointer('pointerup');
  }
  f.ticks(100);
  assert.equal(f.messages.length, 0);
  assert.equal(f.actions.length, 0);
  f.controller.destroy();
  f.tap('church');
  f.ticks(100);
  assert.equal(f.messages.length, 0);
});

test('repeat taps preserve the route, a new goal supersedes it, empty snow cancels', (t) => {
  const f = fixture(t);
  f.tap('church');
  f.ticks(5);
  f.tap('church');
  assert.equal(f.messages.length, 1);
  f.tap('tree');
  f.ticks(3);
  f.tap(norm(1750, 1310));
  f.ticks(100);
  assert.deepEqual(f.actions, []);
  f.controller.go('tree');
  f.ticks(10); // Retarget while still walking to the nearer approach point.
  assert.deepEqual(f.actions, []);
  f.controller.go('gifts');
  f.ticks(140);
  assert.deepEqual(
    f.actions.map((x) => x.kind),
    ['gifts'],
  );
});
test('a finger held over a replacement target prevents the previous doorway firing on arrival', (t) => {
  const f = fixture(t);
  f.tap('church');
  f.ticks(20);
  f.target('tree');
  f.pointer('pointerdown');
  f.ticks(60);
  assert.deepEqual(f.actions, []);
  f.pointer('pointerup');
  f.ticks(120);
  assert.deepEqual(
    f.actions.map((a) => a.kind),
    ['tree'],
  );
});

test('all twelve notes dispatch once with the correct final position, including four indoors', async (t) => {
  for (const area of Object.keys(spaces)) {
    const f = fixture(t, area),
      collected = [];
    for (const note of RIBBON_LOCATIONS.filter((n) => n.area === area)) {
      const id = 'note:' + note.id;
      if (collected.length % 2 === 0) f.tap(id);
      else f.controller.go(id);
      f.ticks(650);
      const { kind, value } = f.actions.at(-1) || {};
      assert.equal(kind, 'ribbon', note.id);
      assert.equal(value.id, note.id);
      assert.ok(distance(area, value.position, note.at) < 0.12);
      collected.push(note.id);
      f.controller.setCollectedRibbons(collected);
      await Promise.resolve();
      assert.equal(f.controller.go(id), false);
      assert.equal(f.actions.length, collected.length);
    }
    f.controller.destroy();
  }
});

test('occupied seats do not release the old chair, a note waits for stand acknowledgement', (t) => {
  const f = fixture(t, 'church');
  const seated = (seat, id) => ({
    ...f.me,
    id,
    seat,
    x: SANCTUARY_SEATS[seat].x,
    y: SANCTUARY_SEATS[seat].y,
  });
  f.controller.setPlayers([seated(1, 'self'), seated(2, 'guest')]);
  f.tap('seat:2');
  f.ticks(40);
  assert.deepEqual(
    f.actions.map((a) => a.kind),
    ['hint'],
  );
  assert.equal(f.frame().local.seat, 1);
  f.tap('seat:3');
  f.ticks(5);
  assert.deepEqual(f.actions.at(-1), { kind: 'seat', value: 3 });
  f.controller.setPlayers([seated(3, 'self')]);
  f.tap('note:chapel-pew');
  f.ticks(20);
  assert.equal(f.actions.at(-1).kind, 'stand');
  const { standX: x, standY: y } = SANCTUARY_SEATS[3];
  f.controller.setPlayers([{ ...f.me, x, y, seat: null }]);
  f.ticks(180);
  assert.equal(f.actions.at(-1).kind, 'ribbon');
  assert.equal(f.actions.length, 4);
});

test('the hall reflects host changes and all four festival lots route from one tap', async (t) => {
  const f = fixture(t);
  assert.equal(f.frame().journeyOpen, false);
  f.setGate(true);
  f.ticks();
  assert.equal(f.frame().journeyOpen, true);
  let total = 0;
  for (const id of ['journey', 'reaction', 'bowling', 'ski']) {
    const v = festivalVenues[id];
    assert.equal(places.find((row) => row[0] === id)[2], v.title);
    assert.equal(clear(v.x, v.y - 10), false);
    assert.equal(clear(v.x, v.approach), true);
    f.tap(id);
    f.ticks(450);
    await Promise.resolve();
    assert.equal(f.actions.at(-1).kind, id);
    assert.equal(f.actions.length, ++total);
    assert.equal(f.frame().nearVenue, id);
    assert.ok(distance('plaza', f.frame().local, goals.plaza.get(id).at) < 0.12);
  }
  f.setGate(false);
  f.ticks();
  assert.equal(f.frame().journeyOpen, false);
});

test('touch travels only, checks the current target again and opens exactly once', (t) => {
  const f = fixture(t, 'plaza', true);
  f.tap('ski');
  f.ticks(480);
  assert.equal(f.nearby(), 'ski');
  assert.deepEqual(f.actions, []);
  f.controller.interact('bowling');
  f.ticks(3);
  assert.deepEqual(f.actions, []);
  f.controller.interact('ski');
  f.controller.interact('ski');
  f.ticks(10);
  assert.deepEqual(
    f.actions.map((x) => x.kind),
    ['ski'],
  );
});
test('local rest locks touch, keys and map until stand, teleport clears rest', (t) => {
  for (const [area, id] of [
    ['plaza', 'bench:0'],
    ['plaza', 'bench:1'],
    ['cafe', 'chair:0'],
    ['cafe', 'chair:1'],
    ['cafe', 'hearth'],
  ]) {
    const f = fixture(t, area, true);
    f.tap(id);
    f.ticks(540);
    assert.equal(f.nearby(), id);
    f.controller.interact(id);
    f.ticks(10);
    const p = f.controller.snapshot();
    assert.ok(f.frame().local.sitting);
    f.tap({ x: 0.5, y: 0.5 });
    f.win.dispatchEvent(Object.assign(new Event('keydown'), { key: 'w' }));
    f.ticks(15);
    assert.equal(f.controller.go(spaces[area].start), false);
    assert.deepEqual(f.controller.snapshot(), p);
    assert.equal(f.nearby(), 'stand');
    f.controller.interact('stand');
    f.ticks(5);
    assert.deepEqual(f.controller.snapshot(), p);
    assert.equal(f.frame().local.sitting, false);
    f.controller.go(id, false);
    f.ticks(10);
    f.controller.setPosition(f.me);
    f.ticks(3);
    assert.equal(f.frame().local.sitting, false);
    f.controller.destroy();
  }
});
test('the former oven routes to a single snack stall', (t) => {
  const f = fixture(t);
  assert.ok(f.controller.go('oven'));
  f.ticks(540);
  assert.deepEqual(f.actions, [{ kind: 'treat', value: 'potato' }]);
  assert.equal(goals.plaza.has('oven'), false);
});

test('warmth changes walking and path speed once, expires and never affects the chapel', (t) => {
  for (const area of ['plaza', 'cafe', 'church']) {
    const f = fixture(t, area);
    for (const keys of [true, false]) {
      const walk = (until) => {
        f.controller.setPosition({ ...f.me, ...spaces[area].start });
        f.controller.setFood(null, 0, until);
        const start = f.controller.snapshot();
        if (keys) f.win.dispatchEvent(Object.assign(new Event('keydown'), { key: 'w' }));
        else f.tap({ ...start, y: start.y - 0.12 });
        f.ticks(3);
        if (keys) f.win.dispatchEvent(Object.assign(new Event('keyup'), { key: 'w' }));
        return distance(area, start, f.controller.snapshot());
      };
      const base = walk(0);
      assert.ok(base > 0, area);
      assert.ok(
        Math.abs(walk(Date.now() + 20000) / base - (area === 'church' ? 1 : 1.15)) < 1e-5,
        area + ' ' + keys,
      );
      assert.ok(Math.abs(walk(Date.now() - 1) - base) < 1e-5);
    }
    f.controller.destroy();
  }
});
