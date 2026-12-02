import test from 'node:test';
import assert from 'node:assert/strict';
import { openParty } from '../dist/party-ui.js';
import { createParty, reduceParty } from '../dist/party-model.js';

class Element extends EventTarget {
  constructor(tag) {
    super();
    this.tag = tag;
    this.children = [];
    this.className = '';
    this.textContent = '';
    this.style = { setProperty() {} };
    this.classList = {
      add() {},
      remove() {},
      toggle() {},
      contains() {
        return false;
      },
    };
  }
  append(...nodes) {
    for (const n of nodes) {
      n.parent = this;
      this.children.push(n);
    }
  }
  replaceChildren(...nodes) {
    this.children = [];
    this.append(...nodes);
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter((n) => n !== this);
    this.parent = null;
  }
  setAttribute() {}
  showModal() {
    assert.notEqual(this.open, true);
    this.open = true;
  }
  close() {
    this.open = false;
  }
  getBoundingClientRect() {
    return { width: 640, height: 440 };
  }
  getContext() {
    return new Proxy(
      {},
      {
        get: (_, k) =>
          k === 'createLinearGradient' || k === 'createRadialGradient'
            ? () => ({ addColorStop() {} })
            : k === 'measureText'
              ? () => ({ width: 12 })
              : () => {},
      },
    );
  }
  find(f) {
    return f(this) ? this : this.children.map((n) => n.find(f)).find(Boolean);
  }
  querySelector(s) {
    return this.find((n) =>
      s[0] === '.' ? n.className.split(' ').includes(s.slice(1)) : n.tag === s,
    );
  }
}
function fixture(t, { host = true, phase = 'mini-intro', deferred = false, rejectType } = {}) {
  const roots = {},
    frames = new Map(),
    intervals = new Map();
  let frameId = 0;
  function assign(key, val) {
    roots[key] = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: val });
  }
  const body = new Element('body'),
    doc = Object.assign(new EventTarget(), {
      hidden: false,
      body,
      createElement: (tag) => new Element(tag),
    });
  assign('document', doc);
  assign('window', new EventTarget());
  assign('Image', class {});
  assign('localStorage', { getItem: () => null, setItem() {} });
  assign('requestAnimationFrame', (fn) => {
    frames.set(++frameId, fn);
    return frameId;
  });
  assign('cancelAnimationFrame', (id) => frames.delete(id));
  assign('setInterval', (fn) => {
    intervals.set(++frameId, fn);
    return frameId;
  });
  assign('clearInterval', (id) => intervals.delete(id));
  const party = createParty(
    { id: 'party', teams: [{ name: '별' }, { name: '달' }], seed: 150 },
    100,
  );
  party.phase = phase;
  party.mini = {
    id: 'round-a',
    seed: 3,
    gameId: 'gifts',
    representatives: { 'team-1': '하늘', 'team-2': '은혜' },
    results: {},
  };
  let snapshot = {
    party: phase === 'setup' ? null : party,
    hostId: host ? 'me' : 'other',
    partyMembers: { me: { partyId: 'party', teamId: 'team-1' } },
    partyResults: {},
  };
  let response, board;
  const starts = [],
    requests = [];
  function update(next) {
    snapshot = next;
    board.update(snapshot);
  }
  const games = [{ id: 'gifts', title: '예물 크레인' }];
  board = openParty({
    playerId: 'me',
    room: 'test',
    games,
    profile: {},
    getState: () => snapshot,
    effectsEnabled: () => false,
    send: async (type, payload) => {
      requests.push({ type, payload });
      if (payload.action?.type === rejectType && rejectType)
        return { ok: false, error: '저장 파일 전송 실패' };
      if (deferred && payload.action?.type === 'miniStart')
        await new Promise((resolve) => (response = resolve));
      if (type === 'party') {
        snapshot = { ...snapshot, party: reduceParty(snapshot.party, payload.action, 1000) };
        board.update(snapshot);
      }
      return { ok: true };
    },
    openGame: (opts) => {
      const game = {
        opts,
        closed: false,
        setPaused() {},
        close() {
          if (!this.closed) {
            this.closed = true;
            opts.onClose();
          }
        },
      };
      starts.push(game);
      return game;
    },
  });
  t.after(() => {
    board.close();
    for (const [key, descriptor] of Object.entries(roots)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  const find = (label) => body.find((n) => n.tag === 'button' && n.textContent === label);
  const click = (label) => {
    const el = find(label);
    assert.ok(el, label);
    return el.onclick();
  };
  return {
    get state() {
      return snapshot;
    },
    board,
    starts,
    requests,
    update,
    find,
    click,
    release: () => response(),
    tick() {
      for (const fn of [...intervals.values()]) fn();
    },
    step(stamp) {
      const batch = [...frames];
      frames.clear();
      for (const [, fn] of batch) fn(stamp);
    },
  };
}
test('delayed host launch reserves one slot across official and practice clicks and restores only its own board', async (t) => {
  const f = fixture(t, { deferred: true });
  const official = f.click('대표 선수 시작');
  await f.click('먼저 연습');
  await f.click('대표 선수 시작');
  assert.equal(f.starts.length, 0);
  assert.equal(f.requests.length, 1);
  f.release();
  await official;
  assert.equal(f.starts.length, 1);
  assert.equal(f.starts[0].opts.mode, 'party');
  f.starts[0].close();
  assert.equal(document.body.children[0].open, true);
  await f.click('먼저 연습');
  assert.equal(f.starts[1].opts.mode, 'practice');
  assert.equal(f.requests.length, 1);
});
test('leaving the board before the server acknowledges miniStart cannot open an orphan game dialog', async (t) => {
  const f = fixture(t, { deferred: true });
  const result = f.click('대표 선수 시작');
  f.board.close();
  f.release();
  await result;
  assert.equal(f.starts.length, 0);
  assert.equal(document.body.children.length, 0);
});
test('a participant can practice before the host opens competition; closing or changing the round retires old submissions', async (t) => {
  const f = fixture(t, { host: false });
  assert.equal(f.find('대표 선수 시작'), undefined);
  await f.click('시작 전 연습');
  assert.equal(f.starts[0].opts.mode, 'practice');
  f.starts[0].close();
  f.update({ ...f.state, party: reduceParty(f.state.party, { type: 'miniOpen' }, 350) });
  await f.click('대표 선수 시작');
  const game = f.starts[1];
  assert.equal(game.opts.mode, 'party');
  f.update({ ...f.state, party: reduceParty(f.state.party, { type: 'miniSkip' }, 900) });
  assert.equal(game.closed, true);
  assert.equal(document.body.children[0].open, true);
  assert.equal((await game.opts.onFinish({ rawScore: 5, seconds: 6 })).ok, false);
  assert.equal(f.requests.length, 0);
});
test('a spectator who becomes host after a sled has arrived can acknowledge that same motion', async (t) => {
  const f = fixture(t, { host: false, phase: 'ready' });
  let s = reduceParty(f.state.party, { type: 'roll' }, 200);
  s = reduceParty(s, { type: 'diceResult', rollId: s.roll.id, values: [1] }, 210);
  s = reduceParty(s, { type: 'advance' }, 220);
  f.update({ ...f.state, party: s });
  for (let i = 0; i < 165; i++) f.step(i * 20 + 20);
  assert.equal(f.requests.length, 0);
  f.update({ ...f.state, hostId: 'me' });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(f.requests.filter((r) => r.payload.action?.type === 'moveDone').length, 1);
  assert.equal(f.state.party.teams[0].position, 1);
  assert.equal(f.state.party.phase, 'name3-think');
});
test('a rewind requested while the previous physical dice are visible runs a new throw and records its actual result', async (t) => {
  const f = fixture(t, { phase: 'ready' });
  f.state.party.teams[0].items.push('rewind');
  await f.click('주사위 던지기');
  let stamp = 0;
  async function waitForRoll() {
    for (let i = 0; i < 1300 && f.state.party.phase === 'rolling'; i++) {
      f.step((stamp += 20));
      if (i % 8 === 0) f.tick();
    }
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(f.state.party.phase, 'rolled');
  }
  await waitForRoll();
  const first = f.state.party.roll.id;
  await f.click('모래시계로 다시 굴리기');
  assert.notEqual(f.state.party.roll.id, first);
  await waitForRoll();
  const readings = f.requests.filter((r) => r.payload.action?.type === 'diceResult');
  assert.equal(readings.length, 2);
  assert.notEqual(readings[0].payload.action.rollId, readings[1].payload.action.rollId);
  assert.deepEqual(f.state.party.roll.values, readings[1].payload.action.values);
});
for (const rejected of [false, true])
  test(
    rejected
      ? 'a failed initial backup import retains the real error'
      : 'an initial board backup import opens paused and resumes on request',
    async (t) => {
      const f = fixture(t, { phase: 'setup', rejectType: rejected ? 'restore' : undefined });
      const saved = createParty(
        { id: 'previous-party', teams: [{ name: '여름' }, { name: '겨울' }], seed: 19 },
        150,
      );
      const file = document.body.find((n) => n.type === 'file');
      file.files = [{ text: async () => JSON.stringify({ party: { ...saved, snapshotAt: 300 } }) }];
      await file.onchange();
      if (rejected) {
        assert.equal(f.state.party, null);
        assert.equal(
          document.body.querySelector('.party-notice').textContent,
          '저장 파일 전송 실패',
        );
      } else {
        assert.equal(f.state.party.id, 'previous-party');
        assert.ok(f.state.party.pausedAt);
        await f.click('다시 함께 달리기');
        assert.equal(f.state.party.pausedAt, null);
      }
    },
  );
