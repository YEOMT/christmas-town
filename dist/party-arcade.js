import { arcadeMastery } from './score-rules.js';
import { craneStation } from './party-crane.js';
import { galleryStation } from './party-gallery.js';
import { sneakStation } from './party-sneak.js';

// All input listeners, sound nodes and the active timer live inside the existing game's lifecycle.
function station(id, title, factory) {
  return (ctx) => {
    const field = ctx.field,
      footer = ctx.footer,
      canvas = ctx.element('canvas', 'party-game-canvas'),
      badge = ctx.element('strong', 'party-game-badge');
    const wrapper = ctx.element('div', 'party-game-frame'),
      dialog = field.closest?.('.ct-game-dialog');
    const dpr = Math.max(1, Math.min(1.5, globalThis.devicePixelRatio || 1));
    canvas.width = Math.round(800 * dpr);
    canvas.height = Math.round(420 * dpr);
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', title + ' 게임 화면');
    wrapper.append(canvas, badge);
    field.replaceChildren(wrapper);
    field.classList.add('party-game-field');
    footer.replaceChildren();
    footer.classList.add('party-game-controls');
    dialog?.classList.add('party-game-dialog');
    const g = canvas.getContext('2d'),
      listeners = [];
    let audio,
      ended = false,
      closed = false,
      lastHint = '';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    function listen(target, type, handler, opts) {
      target.addEventListener(type, handler, opts);
      listeners.push(() => target.removeEventListener(type, handler, opts));
    }
    function button(label, handler, css = 'party-key') {
      const b = ctx.element('button', css, label);
      b.type = 'button';
      listen(b, 'click', handler);
      return b;
    }
    function point(event) {
      const bounds = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - bounds.left) * 800) / bounds.width,
        y: ((event.clientY - bounds.top) * 420) / bounds.height,
      };
    }
    function tone(midi = 72, duration = 0.12, volume = 0.06) {
      if (closed || ctx.effectsEnabled?.() === false || document.hidden) return;
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        audio ||= new Audio();
        if (audio.state === 'suspended') audio.resume().catch(() => {});
        const osc = audio.createOscillator(),
          gain = audio.createGain(),
          t = audio.currentTime;
        osc.type = midi < 54 ? 'triangle' : 'sine';
        osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(volume, t + 0.009);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + duration + 0.035);
        osc.connect(gain).connect(audio.destination);
        osc.start(t);
        osc.stop(t + duration + 0.05);
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
      } catch {
        /* Every cue also has a visual counterpart. */
      }
    }
    function hint(message) {
      if (lastHint !== message) {
        lastHint = message;
        ctx.announce(message, 12);
      }
    }
    function finish(points, summary, rows, elapsed) {
      if (ended || closed) return;
      ended = true;
      for (const fn of listeners.splice(0)) fn();
      const recap = ctx.element('div', 'ob-recap');
      for (const [key, val] of rows) {
        const row = ctx.element('p');
        row.append(ctx.element('span', '', key), ctx.element('strong', '', String(val)));
        recap.append(row);
      }
      const rawScore = id === 'snowball' ? Math.round(points) : Math.max(0, Math.round(points));
      ctx.finish(arcadeMastery(id, rawScore), summary, recap, Math.max(0.1, elapsed), { rawScore });
    }
    ctx.onCleanup(() => {
      closed = true;
      for (const fn of listeners.splice(0)) fn();
      audio?.close?.().catch?.(() => {});
      dialog?.classList.remove('party-game-dialog');
    });
    const update = factory({
      ctx,
      footer,
      canvas,
      g,
      listen,
      button,
      point,
      hint,
      tone,
      finish,
      hud: ctx.progress,
      badge: (v) => {
        if (badge.textContent !== v) badge.textContent = v;
      },
    });
    return (dt) => {
      if (!closed && !ended && !document.hidden && !ctx.isPaused?.()) update(dt);
    };
  };
}
export const partyArcadeStations = Object.freeze({
  gifts: station('gifts', '동방박사의 경배', craneStation),
  escape: station('escape', '헤롯을 피해라', sneakStation),
  snowball: station('snowball', '눈덩이 명사수', galleryStation),
});
