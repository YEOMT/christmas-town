import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCarolAudio, musicSettings } from '../dist/carol-audio.js';
test('independent audio defaults and saved preferences', () => {
  const prefs = {};
  const read = (key, fallback) => prefs[key] ?? fallback;
  for (const role of ['solo', 'host', 'guest'])
    assert.equal(musicSettings(role, read).enabled, role !== 'guest');
  prefs['town-carol:guest'] = { enabled: true, volume: 0.31 };
  prefs['town-carol:host'] = { enabled: false, volume: 0.86 };
  assert.deepEqual(musicSettings('guest', read), {
    key: 'town-carol:guest',
    enabled: true,
    volume: 0.31,
  });
  assert.equal(musicSettings('host', read).enabled, false);
  assert.equal(musicSettings('solo', read).volume, 0.65);
});
test('one music scheduler with a bounded crossfade, no restart on packets, no backlog', async () => {
  const clocks = new Set(),
    buses = new Set(),
    voices = [],
    starts = [];
  let ctx;
  class Audio {
    constructor() {
      ctx = this;
      this.currentTime = 0;
      this.state = 'running';
      this.destination = {};
    }
    createGain() {
      const unit = {
        value: 1,
        cancelScheduledValues() {},
        setValueAtTime(x) {
          this.value = x;
        },
        linearRampToValueAtTime(x, at) {
          this.value = x;
          this.end = at;
        },
        exponentialRampToValueAtTime() {},
      };
      const bus = {
        gain: unit,
        disconnect: () => buses.delete(bus),
        connect: (target) => {
          if (target === this.destination) buses.add(bus);
        },
      };
      return bus;
    }
    createOscillator() {
      const o = {
        frequency: {
          setValueAtTime(hz) {
            o.hz = hz;
          },
          exponentialRampToValueAtTime() {},
        },
        connect() {},
        disconnect() {},
        start(at) {
          starts.push([at, o.hz]);
        },
        stop(at) {
          o.end = at;
        },
      };
      voices.push(o);
      return o;
    }
    async close() {}
  }
  const m = createCarolAudio({
    Audio,
    preference: true,
    setTimer: (f) => {
      clocks.add(f);
      return f;
    },
    clearTimer: (f) => clocks.delete(f),
  });
  const tick = (seconds) => {
    ctx.currentTime += seconds;
    for (const v of voices) if (v.end <= ctx.currentTime) v.onended?.();
    for (const clock of clocks) clock();
  };
  await m.unlock();
  const main = () => [...buses].at(-1).gain;
  const volume = main().value;
  assert.match(m.title, /저 들 밖에/);
  const village = main();
  m.area('cafe');
  assert.equal(main(), village);
  m.area('church');
  assert.match(m.title, /고요한 밤/);
  m.select('통기타');
  assert.match(m.title, /저 들 밖에/);
  m.stage('lobby');
  assert.match(m.title, /기쁘다 구주/);
  assert.equal(buses.size, 2);
  const score = main();
  assert.equal(score.end, 1.5);
  tick(1.6);
  assert.equal(buses.size, 1);
  for (const phase of [
    'verse',
    'quiz',
    'reveal',
    'board',
    'ready',
    'game',
    'result',
    'awards',
    'john',
    'prayer',
    'farewell',
  ]) {
    for (let j = 0; j < 10; j++) {
      m.stage(phase);
      await m.unlock();
    }
    assert.equal(main(), score);
    assert.equal(clocks.size, 1);
    if (phase === 'verse') assert.equal(Math.round((score.value / volume) * 100), 20);
    const initial = starts.length;
    for (let i = 0; i < 25; i++) tick(0.1);
    if (['game', 'prayer', 'farewell'].includes(phase)) {
      assert.equal(main().value, 0);
      assert.equal(starts.length, initial);
    } else assert.ok(starts.length > initial);
  }
  m.stage('');
  m.area('plaza');
  assert.equal(m.title, '저 들 밖에 한밤중에');
  m.pause(true);
  assert.equal(buses.size, 0);
  assert.equal(clocks.size, 0);
  tick(700);
  m.pause(false);
  const prev = starts.length;
  tick(98);
  assert.ok(starts.length - prev < 8);
  m.preference(false);
  assert.equal(clocks.size, 0);
  m.preference(true);
  m.volume(0.2);
  assert.equal(main().value, 0.2 * 1.48);
  m.destroy();
  assert.equal(clocks.size, 0);
  assert.equal(buses.size, 0);
});
