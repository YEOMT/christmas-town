import assert from 'node:assert/strict';
import test from 'node:test';
import { freshNativityProgress } from '../dist/nativity-model.js';
import { nativityQuestStation } from '../dist/nativity-quest.js';

// This fixture exercises input, pointer lifetime, and room subscriptions without a renderer.
class Element extends EventTarget {
  constructor(tag, cls = '', label = '') {
    super();
    this.tag = tag;
    this.className = cls;
    this.textContent = label;
    this.children = [];
    this.dataset = {};
    this.style = {};
    this.classList = { add() {}, remove() {}, toggle() {} };
  }
  append(...nodes) {
    this.children.push(...nodes);
  }
  replaceChildren(...nodes) {
    this.children = nodes;
  }
  remove() {}
  setAttribute() {}
  getContext() {
    return null;
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, width: 360, height: 248 };
  }
  find(check) {
    return check(this) ? this : this.children.map((n) => n.find(check)).find(Boolean);
  }
}

test('room snapshots preserve continuous keyboard, captured joystick and tap routes as teammates move or collect', (t) => {
  const originalWindow = globalThis.window,
    originalDocument = globalThis.document;
  globalThis.window = new EventTarget();
  globalThis.document = Object.assign(new EventTarget(), {
    hidden: false,
    createElement: (tag) => new Element(tag),
  });
  t.after(() => {
    if (originalWindow) globalThis.window = originalWindow;
    else delete globalThis.window;
    if (originalDocument) globalThis.document = originalDocument;
    else delete globalThis.document;
  });
  const field = new Element('section'),
    footer = new Element('footer'),
    remembered = [],
    cleanups = [];
  const peers = [{ id: 'peer', x: 650, y: 480 }],
    moves = [];
  let snapshot = freshNativityProgress(),
    notify;
  const station = nativityQuestStation({
    field,
    footer,
    element: (...args) => new Element(...args),
    coop: {
      state: snapshot,
      subscribe: (f) => {
        notify = f;
        return () => {
          notify = null;
        };
      },
    },
    onMove: (p) => moves.push(p),
    onCleanup: (f) => cleanups.push(f),
    rememberVerse: (v) => remembered.push(v.id),
    musicEnabled: false,
    effectsEnabled: () => false,
  });
  const advance = () => {
    notify(structuredClone(snapshot));
    station.setCoopState(structuredClone(snapshot));
    peers[0].x += 1;
    station.setPeers(peers);
    station(0.05);
  };
  const control = (cls) => footer.find((n) => n.className.split(' ').includes(cls));
  footer.find((n) => n.textContent === '함께 탐험 시작').onclick();
  const canvas = field.find((n) => n.tag === 'canvas'),
    stick = control('nq-stick'),
    start = station.getAvatar();
  window.dispatchEvent(Object.assign(new Event('keydown'), { code: 'ArrowUp' }));
  for (let i = 0; i < 12; i++) advance();
  window.dispatchEvent(Object.assign(new Event('keyup'), { code: 'ArrowUp' }));
  assert.ok(station.getAvatar().y < start.y - 95);
  const beforeStick = station.getAvatar(),
    pointer = { pointerId: 5, clientX: 350, clientY: 124, preventDefault() {} };
  stick.onpointerdown(pointer);
  for (let i = 0; i < 12; i++) {
    if (i === 4) snapshot = { ...snapshot, collected: { 4: true }, revision: 1 };
    advance();
  }
  stick.onpointerup(pointer);
  assert.strictEqual(control('nq-stick'), stick);
  assert.strictEqual(
    field.find((n) => n.tag === 'canvas'),
    canvas,
  );
  assert.ok(station.getAvatar().x > beforeStick.x + 95);
  assert.equal(remembered.length, 1);
  const beforeTap = station.getAvatar();
  canvas.onpointerdown({ button: 0, clientX: 75, clientY: 136, preventDefault() {} });
  station(0);
  for (let i = 0; i < 20; i++) advance();
  const end = station.getAvatar();
  assert.ok(Math.hypot(end.x - beforeTap.x, end.y - beforeTap.y) > 85);
  assert.ok(moves.length > 4);
  assert.equal(remembered.length, 1);
  for (const cleanup of cleanups) cleanup();
  assert.equal(notify, null);
});
