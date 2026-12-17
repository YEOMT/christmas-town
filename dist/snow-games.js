import { GAMES4, normalizeGame } from './party-core.js';
const reactionRule = GAMES4.find((g) => g.id === 'reaction');
export const reactionPoints = (ms) => normalizeGame(reactionRule, ms);
import { startLabel, showCountdown } from './arcade-start.js';
import { createAlley } from './snow-bowling.js';
import { createSlalom } from './snow-ski.js';
import { snowPainter } from './snow-art.js';

const labels = { ski: '눈길 스키', bowling: '펭귄 볼링', reaction: '번개 두더지' };
const tips = { ski: '깃발 사이로!', bowling: '', reaction: '' };
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
function readEffects() {
  try {
    return localStorage.getItem('christmas-town:effects') !== 'off';
  } catch {
    return true;
  }
}
let reserved;
export function primeCountdown() {
  if (!readEffects() || !globalThis.AudioContext) return;
  try {
    reserved ??= new AudioContext();
    reserved.resume().catch(() => {});
  } catch {}
}
export function releaseCountdown() {
  reserved?.close().catch(() => {});
  reserved = null;
}
// The shared clock owns count sounds. It stays unlocked across a station change.
let previousBeat = '';
export function countdownBeat(phase, label) {
  if (
    !/^[123]$/.test(label) ||
    phase + label === previousBeat ||
    !reserved ||
    !readEffects() ||
    document.hidden
  )
    return;
  previousBeat = phase + label;
  try {
    const c = reserved,
      t = c.currentTime,
      o = c.createOscillator(),
      g = c.createGain();
    o.frequency.value = label === '1' ? 660 : 494;
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + 0.16);
  } catch {}
}
function createSound() {
  let ctx = null,
    lastHit = -Infinity,
    lastBall = -Infinity,
    enabled = readEffects(),
    closed = false;
  function unlock() {
    if (!enabled || closed) return;
    try {
      if (!ctx) ctx = new AudioContext();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch {}
  }
  function tone(start, end, time, volume = 0.05, delay = 0, noise = false) {
    if (!enabled || closed || document.hidden || ctx?.state !== 'running') return;
    const t = ctx.currentTime + delay;
    const level = ctx.createGain();
    level.gain.setValueAtTime(0.0001, t);
    level.gain.exponentialRampToValueAtTime(volume, t + 0.007);
    level.gain.exponentialRampToValueAtTime(0.0001, t + time);
    const osc = noise ? ctx.createBufferSource() : ctx.createOscillator();
    if (noise) {
      const buffer = ctx.createBuffer(1, Math.ceil(time * ctx.sampleRate), ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      osc.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(start, t);
      filter.frequency.exponentialRampToValueAtTime(end, t + time);
      osc.connect(filter);
      filter.connect(level);
    } else {
      osc.frequency.setValueAtTime(start, t);
      osc.frequency.exponentialRampToValueAtTime(end, t + time);
      osc.connect(level);
    }
    level.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + time);
  }
  return {
    get enabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      try {
        localStorage.setItem('christmas-town:effects', enabled ? 'on' : 'off');
      } catch {}
      if (!enabled) {
        ctx?.close().catch(() => {});
        ctx = null;
      } else {
        unlock();
        tone(660, 880, 0.25);
      }
    },
    close() {
      closed = true;
      ctx?.close().catch(() => {});
      ctx = null;
    },
    unlock,
    carve() {
      tone(3700, 490, 0.38, 0.12, 0, true);
    },
    hit(force, source) {
      const t = performance.now();
      if (source === 'ball' && t - lastBall >= 120) {
        tone(185, 65, 0.15, 0.09);
        lastBall = t;
      }
      if (t - lastHit < 65) return;
      lastHit = t;
      tone(740, 233, 0.115, Math.min(0.105, force * 0.012));
      tone(1400, 900, 0.16, 0.07, 0.024, true);
    },
    roll() {
      tone(150, 92, 0.85, 0.26, 0, true);
      tone(114, 47, 0.37, 0.09);
    },
    aim() {
      tone(520, 740, 0.15);
    },
    pop() {
      tone(334, 900, 0.12, 0.052);
    },
    success() {
      tone(1020, 890, 0.24);
      tone(1320, 1320, 0.28, 0.04, 0.074);
    },
    miss() {
      tone(190, 84, 0.31, 0.078);
    },
  };
}
// Reaction is measured on this device. No wall time, server time or network delay enters this calculation.
export function reactionTrial(wait) {
  let shown,
    locked = null;
  return {
    get result() {
      return locked;
    },
    get visible() {
      return shown !== undefined && !locked;
    },
    invalidate() {
      return (locked ??= { rawScore: 0, status: 'technical', detail: '화면 가림 · 측정 무효' });
    },
    show(now, elapsed) {
      if (locked || elapsed < wait || shown !== undefined) return;
      shown = now;
    },
    expire(now) {
      if (!locked && shown !== undefined && now - shown >= 1500)
        locked = { rawScore: 0, status: 'miss', detail: '시간이 지났어요' };
      return locked;
    },
    strike(now) {
      if (locked || this.expire(now)) return locked;
      if (shown === undefined)
        return (locked = { rawScore: 0, status: 'early', detail: '조금 빨랐어요' });
      const rawScore = Math.round(now - shown);
      return (locked = {
        rawScore,
        status: 'ok',
        detail: reactionPoints(rawScore) === 0 ? '환산 0점' : '한 번에 성공!',
      });
    },
  };
}

// Share the live renderer with the arcade cards. Draw once on first visit.
const thumbnails = new Map();
export function snowThumbnail(id) {
  if (!Object.hasOwn(labels, id)) return '';
  if (!thumbnails.has(id)) {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 360;
    let m;
    if (id === 'ski') {
      m = createSlalom(7, true);
    } else if (id === 'bowling') {
      m = { alley: createAlley({ practice: false }), aim: 0.25, power: null };
    } else m = { visible: true, time: 2 };
    snowPainter(c, id, false, true)(m, 1.25);
    thumbnails.set(id, '<img alt="" width="640" height="360" src="' + c.toDataURL() + '">');
  }
  return thumbnails.get(id);
}

export function openSnowGame(options) {
  const { id, onFinish, onClose, mode, seed = 1, now = Date.now } = options;
  if (!Object.hasOwn(labels, id)) throw Error('종목을 다시 선택해 주세요.');
  const practice = mode === 'practice',
    ski = id === 'ski',
    bowl = id === 'bowling',
    reaction = id === 'reaction';
  const duration = practice ? (reaction ? 9 : bowl ? 26 : 16) : reaction ? 9 : bowl ? 75 : 40;
  const controller = new AbortController(),
    sound = createSound();
  const on = (el, type, fn, capture = false) =>
    el.addEventListener(type, fn, { signal: controller.signal, capture });
  const dialog = document.createElement('dialog');
  dialog.className = 'snow-game';
  dialog.setAttribute('aria-label', labels[id]);
  dialog.dataset.game = id;
  const official = mode === 'official';
  dialog.dataset.stage = 'ready';
  dialog.innerHTML = `<header class="snow-head"><strong><small>${practice ? '연습' : official ? '본경기' : '도전'}</small>${labels[id]}</strong>
  <button type="button" class="snow-mute" aria-label="효과음">
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M3 9h4l5-4v14l-5-4H3z"/><path class="snow-loud" d="M16 8Q19 12 16 16M19 5Q25 12 19 19"/><path class="snow-silent" d="M16 9l6 6M16 15l6-6"/></svg><span>효과음</span>
  </button>
  <button type="button" class="snow-close">닫기</button></header>
  <div class="snow-hud"><span></span><span></span></div>
  <div class="snow-stage"><canvas role="img" aria-label="${labels[id]} 경기장"></canvas><div class="snow-note" aria-live="polite"></div></div>
  <div class="snow-foot"><div class="snow-tip"></div><button type="button" class="snow-tap"></button><div class="snow-key" aria-hidden="true"><kbd>Space</kbd> 또는 화면 누르기</div></div>`;
  const $ = (s) => dialog.querySelector(s),
    canvas = $('canvas'),
    button = $('.snow-tap'),
    note = $('.snow-note'),
    tip = $('.snow-tip'),
    mute = $('.snow-mute');
  const prefersStill =
    matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.matches('.still,.simple-map');
  const paint = snowPainter(canvas, id, prefersStill);
  const text = (el, v) => {
    if (el.textContent !== v) el.textContent = v;
  };
  function volume() {
    mute.setAttribute('aria-pressed', String(sound.enabled));
    mute.title = '효과음 ' + (sound.enabled ? '켜짐' : '꺼짐');
  }
  volume();
  on(mute, 'click', () => {
    sound.toggle();
    volume();
    button.focus({ preventScroll: true });
  });
  const prior = document.activeElement;
  document.body.append(dialog);
  dialog.showModal();
  button.focus({ preventScroll: true });
  let start = official ? (options.startsAt ?? now()) : Infinity,
    end = official ? (options.endsAt ?? start + duration * 1000) : Infinity;
  let active = false,
    closed = false,
    done = false,
    frame = 0,
    elapsed = 0,
    monoStart = 0,
    priorFrame = 0,
    trial;
  let model,
    pressed,
    returning = false,
    finishedAt = 0,
    lastHit = -100;
  const opening = ski
    ? createSlalom(seed, practice)
    : bowl
      ? { alley: createAlley({ practice }), aim: 0, spin: 0, power: null }
      : { visible: false, time: 0 };
  const ready = () => {
    paint(opening, 0);
    setButton(official ? '' : '시작', official);
    if (official) {
      note.classList.add('snow-count');
      showCountdown(note, startLabel(start, now(), labels[id]));
    }
  };
  const held = new Set();
  function close() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(frame);
    controller.abort();
    sound.close();
    dialog.close();
    dialog.remove();
    if (prior?.isConnected) prior.focus({ preventScroll: true });
    onClose?.();
  }
  function leave() {
    if (!done && official) {
      if (!window.confirm('지금 나가면 이번 경기를 다시 할 수 없어요. 나갈까요?')) return;
      finish(0, 'left', '경기 중 나감');
    }
    close();
  }
  on($('.snow-close'), 'click', leave);
  on(dialog, 'cancel', (e) => {
    e.preventDefault();
    leave();
  });
  function show(x, sub) {
    note.textContent = x;
    if (sub) {
      const small = document.createElement('small');
      small.textContent = sub;
      note.append(small);
    }
  }
  function hud(left, right) {
    text($('.snow-hud span'), left);
    text($('.snow-hud span:last-child'), right);
  }
  function setButton(str, disabled = false) {
    text(button, str);
    if (button.getAttribute('aria-disabled') !== String(disabled))
      button.setAttribute('aria-disabled', String(disabled));
  }
  function finish(rawScore, status, detail) {
    if (closed || done) return;
    pressed = null;
    done = true;
    dialog.dataset.stage = 'finished';
    note.hidden = false;
    note.classList.remove('snow-count', 'count-title');
    cancelAnimationFrame(frame);
    if (model) {
      note.classList.remove('snow-count');
      model.done = true;
      if (reaction) model.visible = false;
      paint(model, elapsed);
    }
    const score =
      status === 'technical'
        ? '측정 무효'
        : reaction && status === 'ok'
          ? rawScore + ' ms'
          : rawScore + '점';
    if (status === 'ok' && (!reaction || reactionPoints(rawScore) > 0)) sound.success();
    else sound.miss();
    hud(practice ? '연습 끝' : '경기 끝', score);
    note.classList.add('snow-end');
    show(score, detail);
    text(tip, '');
    const local = options.manualStart;
    setButton(local ? (practice ? '다시 연습' : '재도전') : '돌아가기');
    finishedAt = performance.now();
    const outcome = {
      rawScore,
      seconds: Math.max(0, Math.round(elapsed * 100) / 100),
      status,
      detail,
    };
    if (!local || !practice)
      Promise.resolve(onFinish?.(outcome)).then((r) => {
        if (r?.label && !closed) text(tip, r.label);
      });
    if (local && practice) {
      const next = document.createElement('button');
      next.className = 'snow-tap';
      next.type = 'button';
      next.textContent = '도전';
      on(next, 'click', () => {
        if (performance.now() - finishedAt >= 460) {
          close();
          options.onRetry?.('challenge');
        }
      });
      const row = document.createElement('div');
      row.className = 'snow-replay';
      button.before(row);
      row.append(button, next);
    }
  }
  const invalid = () => finish(0, 'technical', '화면 전환 · 측정 무효');
  function begin() {
    active = true;
    dialog.dataset.stage = 'playing';
    if (official) button.focus({ preventScroll: true });
    note.hidden = false;
    note.classList.remove('snow-count', 'count-title');
    note.classList.remove('snow-end');
    text(note, '');
    canvas.setAttribute('aria-label', labels[id] + ' 경기장');
    text(tip, tips[id]);
    if (ski) model = opening;
    if (bowl)
      model = {
        alley: createAlley({ practice, hit: sound.hit }),
        aim: 0,
        spin: 0,
        locked: false,
        follow: 0,
        power: null,
        delay: 0,
        sweep: 0,
      };
    if (reaction) {
      const r = crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
      trial = reactionTrial(1650 + 2400 * r);
      model = { visible: false, time: 0 };
      monoStart = performance.now();
      priorFrame = monoStart;
    }
  }
  function tick() {
    if (closed || done) return;
    const stamp = now(),
      mono = performance.now();
    if (!active && stamp < start) {
      if (official) showCountdown(note, startLabel(start, stamp, labels[id]));
      return;
    }
    if (!active) {
      // Do not turn a throttled countdown into an extra or shortened reaction trial.
      if (reaction && !practice && stamp - start > 1000) return invalid();
      elapsed = 0;
      begin();
    }
    const remaining = Math.max(0, Math.ceil((end - stamp) / 1000));
    const next = Math.max(elapsed, (stamp - start) / 1000),
      dt = next - elapsed;
    elapsed = next;
    if (reaction) {
      if (document.hidden || mono - priorFrame > (trial.visible ? 300 : 1000)) return invalid();
      priorFrame = mono;
      const before = trial.visible;
      trial.show(mono, mono - monoStart);
      model.visible = trial.visible;
      model.time = elapsed;
      if (!before && trial.visible) {
        sound.pop();
        canvas.setAttribute('aria-label', '두더지가 나타났어요');
      }
      if (trial.expire(mono) || stamp >= end) return finish(0, 'miss', '시간이 지났어요');
      hud('', '');
      setButton('치기');
    } else if (ski) {
      const event = model.event;
      model.step(Math.max(0, Math.min(dt, dt + (end - stamp) / 1000)));
      if (model.event !== event) {
        if (model.event.type === 'gate') sound.aim();
        if (model.event.type === 'gold') sound.success();
        if (model.event.type === 'crash') sound.miss();
      }
      if (model.done || stamp >= end)
        return finish(
          model.score,
          'ok',
          Math.round(model.z) +
            'm · 깃발 ' +
            model.gates +
            '개 · 황금 ' +
            model.golden +
            '개 · 충돌 ' +
            model.crashes +
            '번',
        );
      setButton(model.dir > 0 ? '← 왼쪽으로' : '오른쪽으로 →');
      hud(
        remaining + '초 · ' + Math.round(model.z) + 'm',
        '깃발 ' + model.gates + '개 · ' + model.score + '점',
      );
    } else {
      const a = model.alley;
      if (stamp >= end) a.end();
      if (a.rolling) {
        a.step(dt);
        if (!a.rolling) {
          model.power = null;
          model.follow = 0;
          model.spin = 0;
          model.locked = false;
          model.aim = 0;
          model.sweep = 0;
          model.delay = 1.12;
          if (!a.done) (a.last.count ? sound.success : sound.miss)();
        }
      } else if (model.delay > 0) model.delay = Math.max(0, model.delay - dt);
      else {
        model.sweep += dt;
        if (!model.locked) model.spin = Math.sin(model.sweep * 1.95);
        else if (model.power == null) model.aim = 2.42 * Math.sin(model.sweep * 1.35 - 0.78);
        else model.power = 1 - Math.abs((model.sweep % 2) - 1);
      }
      if (a.done) {
        const last = a.last;
        const msg = last
          ? (last.bonus || (last.gutter ? '옆길로 쏙' : last.count + '마리 성공')) +
            ' · ' +
            a.frames.map((f) => f.join(' + ')).join(' / ')
          : '시간이 지났어요';
        return finish(a.score, 'ok', msg);
      }
      hud(
        (a.expired ? '마지막 공' : remaining + '초') + ' · ' + (a.frames[0].length + 1) + '/2구',
        '남은 ' + a.pins.length + '마리 · ' + a.score + '점',
      );
      setButton(
        a.rolling
          ? '굴러가는 중'
          : model.delay
            ? '다음 준비'
            : !model.locked
              ? '회전 고정'
              : model.power == null
                ? '방향 고정'
                : '굴리기',
        a.rolling || model.delay > 0,
      );
      text(
        tip,
        a.rolling || model.delay
          ? ''
          : !model.locked
            ? '1/3 회전'
            : model.power == null
              ? '2/3 방향'
              : '3/3 힘',
      );
    }
    paint(model, elapsed);
  }
  function loop() {
    if (closed || done) return;
    if (!document.hidden) tick();
    if (!closed && !done) frame = requestAnimationFrame(loop);
  }
  function input() {
    const t = performance.now();
    sound.unlock();
    if (closed || t - lastHit < 72) return;
    lastHit = t;
    if (done) {
      if (t - finishedAt < 460) return;
      close();
      if (options.manualStart) options.onRetry?.(mode);
      return;
    }
    if (!active) {
      if (!official) {
        start = now();
        end = start + duration * 1000;
        loop();
        return;
      }
      if (now() < start) return;
      tick();
      if (!active || done) return;
    }
    if (now() >= end || document.hidden) return;
    if (reaction) {
      if (t - priorFrame > (trial.visible ? 300 : 1000)) return invalid();
      const r = trial.strike(t);
      finish(r.rawScore, r.status, r.detail);
      return;
    }
    // Bring the simulation up to input time before changing its target.
    tick();
    if (done || closed) return;
    if (ski) {
      model.tap();
      setButton(model.dir > 0 ? '← 왼쪽으로' : '오른쪽으로 →');
      sound.carve();
    } else if (!model.alley.rolling && model.delay <= 0) {
      if (!model.locked) {
        model.locked = true;
        model.sweep = 0;
        setButton('방향 고정');
        sound.aim();
      } else if (model.power === null) {
        model.power = 0;
        model.sweep = 0;
        setButton('굴리기');
        sound.aim();
      } else if (model.alley.launch(model.aim, model.power, model.spin)) {
        setButton('굴러가는 중', true);
        sound.roll();
      }
    }
  }
  function release() {
    pressed = null;
  }
  for (const target of [button, canvas]) {
    // Finish a return gesture on its click, after the finger has lifted.
    // Closing on pointerdown can deliver that same tap to the next-stage button below.
    let arming = null;
    on(target, 'click', (e) => {
      if (
        (done && target === button && (returning || e.detail > 0)) ||
        (arming !== null &&
          !active &&
          target === button &&
          (e.pointerId == null || e.pointerId === arming))
      )
        input();
      arming = null;
      returning = false;
    });
    on(target, 'pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0 || pressed != null || held.size) return;
      returning = done && target === button;
      if (done) return;
      if (!active && !official) {
        if (target === button) {
          arming = e.pointerId;
          pressed = e.pointerId;
          target.setPointerCapture(e.pointerId);
        }
        return;
      }
      e.preventDefault();
      pressed = e.pointerId;
      target.setPointerCapture(e.pointerId);
      input();
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
      on(target, name, (e) => {
        if (e.pointerId === arming && name === 'pointercancel') arming = null;
        if (pressed === e.pointerId) release();
      });
  }
  on(window, 'resize', () => {
    if (done && model) paint(model, elapsed);
    else if (!active) ready();
  });
  on(button, 'click', (e) => {
    if (!e.detail && !e.pointerType) input();
  });
  on(
    window,
    'keydown',
    (e) => {
      if (e.code !== 'Space' && e.code !== 'Enter') return;
      if (
        e.target !== button &&
        e.target !== dialog &&
        (e.code === 'Enter' || dialog.contains(e.target))
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat || held.size || pressed != null) return;
      held.add(e.code);
      input();
    },
    true,
  );
  on(
    window,
    'keyup',
    (e) => {
      if (held.delete(e.code)) release();
    },
    true,
  );
  const reset = () => {
    release();
    held.clear();
  };
  for (const name of ['blur', 'orientationchange']) on(window, name, reset);
  on(document, 'visibilitychange', () => {
    reset();
    if (document.hidden && reaction && !done && (active || now() >= start)) invalid();
  });
  on(window, 'pagehide', () => {
    if (official && !done) invalid();
    close();
  });
  ready();
  if (official) loop();
  return {
    close,
    update: () => {
      if (official && (!reaction || !active)) tick();
    },
  };
}
