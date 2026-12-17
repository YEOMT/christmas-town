import { arcadeMastery } from './score-rules.js';
import { drawAvatar } from './avatar.js';

export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export function createOneButtonKit(ctx, config) {
  const el = (tag, cls, text) => ctx.element(tag, cls, text);
  const wrap = el('section', 'ob-game');
  const top = el('div', 'ob-score-row');
  const stage = el('strong', 'ob-stage', config.title);
  const score = el('strong', 'ob-score', '0점');
  const combo = el('span', 'ob-combo', '천천히 보고 한 번씩');
  top.append(stage, score, combo);
  const instruction = el('p', 'ob-instruction', config.instruction);
  const canvas = el('canvas', 'ob-canvas');
  const scale = Math.min(
    2.5,
    Math.max(
      1,
      (Math.min(globalThis.innerWidth || 640, 1400) * (globalThis.devicePixelRatio || 1)) / 640,
    ),
  );
  canvas.width = Math.round(640 * scale);
  canvas.height = Math.round(360 * scale);
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', config.title + '. ' + config.instruction);
  const hint = el('p', 'ob-hint', '준비됐을 때 아래 버튼을 누르세요.');
  hint.setAttribute('role', 'status');
  wrap.append(top, instruction, canvas, hint);
  ctx.field.replaceChildren(wrap);
  ctx.field.classList.add('ob-field');
  ctx.field.closest?.('.ct-game-dialog')?.classList.add('ob-dialog');
  const button = el('button', 'ob-action', '준비됐어요 · 시작');
  button.type = 'button';
  const help = el('p', 'ob-control-note', '화면 터치 · 버튼 · 스페이스');
  ctx.footer.replaceChildren(button, help);
  ctx.footer.classList.add('ob-controls');
  const k = {
    canvas,
    g: canvas.getContext('2d'),
    width: 640,
    height: 360,
    started: false,
    ended: false,
    paused: false,
    time: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    onPress: null,
    onStart: null,
  };
  k.g.scale(scale, scale);
  let label = config.buttonLabel || '누르기',
    disposed = false,
    audio,
    flash = 0;
  let lastPress = -Infinity;
  const particles = [];
  const reduced =
    (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) ||
    globalThis.document?.documentElement?.classList.contains('still');
  function stopAudio() {
    if (audio) {
      audio.close?.().catch?.(() => {});
      audio = null;
    }
  }
  function press() {
    if (disposed || k.ended || document.hidden || ctx.canInput?.() === false) return;
    const now = performance.now();
    if (now - lastPress < 110) return;
    lastPress = now;
    if (!k.started) k.begin();
    else k.onPress?.();
  }
  k.begin = () => {
    if (k.started || disposed || k.ended) return;
    k.started = true;
    button.textContent = label;
    hint.textContent = config.instruction;
    k.onStart?.();
  };
  function tap(e) {
    if (e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    press();
  }
  canvas.addEventListener('pointerdown', tap);
  // Pointer presses commit on contact. A non-pointer click supports assistive activation.
  const activate = (e) => {
    if (!e.detail && !e.pointerType) press();
  };
  button.addEventListener('pointerdown', tap);
  button.addEventListener('click', activate);
  function key(e) {
    if (!['Space', 'Enter'].includes(e.code) || disposed || k.ended) return;
    if (e.target?.closest?.('input,textarea,select,a,summary')) return;
    if (e.target?.closest?.('button') && e.target !== button) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) press();
  }
  window.addEventListener('keydown', key, true);
  ctx.onCleanup(() => {
    disposed = true;
    k.ended = true;
    button.removeEventListener('click', activate);
    button.removeEventListener('pointerdown', tap);
    canvas.removeEventListener('pointerdown', tap);
    window.removeEventListener('keydown', key, true);
    stopAudio();
    particles.length = 0;
  });
  k.step = (dt) => {
    if (disposed || k.ended || document.hidden || !k.started || k.paused) return false;
    const d = clamp(dt, 0, 0.25);
    k.time += d;
    flash = Math.max(0, flash - d);
    for (const p of particles) {
      p.life -= d;
      p.x += p.vx * d;
      p.y += p.vy * d;
      p.vy += 65 * d;
    }
    for (let i = particles.length - 1; i >= 0; i--)
      if (particles[i].life <= 0) particles.splice(i, 1);
    return true;
  };
  k.setStage = (text) => {
    if (stage.textContent !== text) stage.textContent = text;
  };
  k.setHint = (text) => {
    if (hint.textContent !== text) hint.textContent = text;
  };
  k.setButton = (text) => {
    label = text;
    if (k.started) button.textContent = text;
  };
  k.setPaused = (value) => {
    k.paused = Boolean(value);
  };
  k.progress = (n, total = config.total) => {
    ctx.progress(config.title, n, total);
  };
  k.feedback = (text, quality = 'good') => {
    hint.textContent = text;
    hint.dataset.quality = quality;
    wrap.dataset.quality = quality;
    flash = 0.28;
  };
  k.award = (points, text, quality = 'good') => {
    k.score += Math.round(points);
    if (quality === 'miss') k.combo = 0;
    else {
      k.combo++;
      k.bestCombo = Math.max(k.bestCombo, k.combo);
    }
    score.textContent = Math.max(0, k.score).toLocaleString('ko-KR') + '점';
    combo.textContent = k.combo > 1 ? k.combo + '번 연속 성공' : '다음 기회도 있어요';
    k.feedback(text, quality);
    if (quality !== 'miss') {
      k.burst(320, 155, quality === 'perfect' ? '#ffdc86' : '#9de4ce');
      k.tone(quality === 'perfect' ? 79 : 72);
    }
  };
  k.burst = (x, y, color = '#ffe3a1') => {
    if (reduced) return;
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * (45 + i * 3),
        vy: Math.sin(angle) * 60 - 35,
        life: 0.7,
        color,
      });
    }
  };
  k.paintEffects = () => {
    const g = k.g;
    if (!g) return;
    g.save();
    for (const p of particles) {
      g.globalAlpha = Math.min(1, p.life * 2);
      drawStar(g, p.x, p.y, 4, p.color);
    }
    if (flash > 0 && !reduced) {
      g.globalAlpha = flash * 0.17;
      g.fillStyle = '#fff0cc';
      g.fillRect(0, 0, 640, 360);
    }
    g.restore();
  };
  k.tone = (midi = 72, duration = 0.15) => {
    if (ctx.effectsEnabled?.() === false || disposed || document.hidden) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audio ||= new Audio();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const t = audio.currentTime,
        osc = audio.createOscillator(),
        gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.055, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration + 0.1);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + duration + 0.12);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    } catch {
      /* The visible judgement always works without audio. */
    }
  };
  k.finish = (title, rows = []) => {
    if (k.ended || disposed) return;
    k.ended = true;
    button.disabled = true;
    stopAudio();
    const recap = el('div', 'ob-recap');
    for (const [name, value] of rows) {
      const row = el('p');
      row.append(el('span', '', name), el('strong', '', String(value)));
      recap.append(row);
    }
    const rawScore = Math.max(0, Math.round(k.score));
    ctx.finish(arcadeMastery(config.id, rawScore), title, recap, Math.max(0.1, k.time), {
      rawScore,
    });
  };
  k.progress(0);
  return k;
}

export function drawStar(g, x, y, r = 8, color = '#ffe2a3') {
  g.save();
  g.translate(x, y);
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      s = i % 2 ? r * 0.43 : r;
    const px = Math.cos(a) * s,
      py = Math.sin(a) * s;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath();
  g.fill();
  g.restore();
}
export function drawSheep(g, x, y, scale = 1) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.fillStyle = '#2a34484d';
  g.beginPath();
  g.ellipse(0, 2, 24, 7, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#534650';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(-12, 0);
  g.lineTo(-12, -17);
  g.moveTo(12, 0);
  g.lineTo(12, -17);
  g.stroke();
  g.fillStyle = '#fff3db';
  for (const [dx, dy, r] of [
    [-13, -25, 13],
    [0, -32, 14],
    [13, -28, 13],
    [-4, -18, 17],
  ]) {
    g.beginPath();
    g.arc(dx, dy, r, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#6e5864';
  g.beginPath();
  g.ellipse(23, -20, 10, 13, -0.22, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fff8e8';
  g.beginPath();
  g.arc(26, -23, 2, 0, Math.PI * 2);
  g.fill();
  g.restore();
}
export function drawGift(g, x, y, type = 0, scale = 1) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  const colors = ['#f3c86c', '#8bd6bb', '#c4a4e4'];
  const color = colors[type % 3];
  g.fillStyle = '#17243b50';
  g.beginPath();
  g.ellipse(0, 4, 28, 8, 0, 0, Math.PI * 2);
  g.fill();
  if (type % 3 === 0) {
    g.fillStyle = '#b47a36';
    g.fillRect(-24, -27, 48, 27);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-24, -27);
    g.lineTo(-13, -44);
    g.lineTo(14, -44);
    g.lineTo(24, -27);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffe8a2';
    g.fillRect(-4, -38, 8, 38);
  } else {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(0, -20, 23, 23, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f9d58c';
    g.fillRect(-14, -42, 28, 9);
    g.fillRect(-5, -50, 10, 8);
    g.fillRect(-21, -24, 42, 6);
  }
  drawStar(g, -6, -26, 6, '#fff3be');
  g.restore();
}
export function drawAvatarAt(g, profile, x, y, scale = 1, time = 0, direction = 'front') {
  drawAvatar(g, profile, x, y, scale, { direction, time, step: time * 7 });
}
export function paintNight(g, time = 0, { variant = 'snow', stage = 0 } = {}) {
  const sky = g.createLinearGradient(0, 0, 0, 360);
  sky.addColorStop(0, ['#142c48', '#273558', '#36324e'][stage % 3]);
  sky.addColorStop(1, variant === 'desert' ? '#99766e' : '#688c9b');
  g.fillStyle = sky;
  g.fillRect(0, 0, 640, 360);
  for (let i = 0; i < 33; i++) {
    const x = (i * 127 + 31) % 640,
      y = (i * 79 + 13) % 210;
    g.globalAlpha = 0.35 + 0.3 * Math.sin(time * 0.7 + i);
    drawStar(g, x, y, i % 5 === 0 ? 3 : 1.5, '#ffefd0');
  }
  g.globalAlpha = 1;
  const moon = g.createRadialGradient(526, 66, 4, 526, 66, 72);
  moon.addColorStop(0, '#ffe5a23b');
  moon.addColorStop(1, '#ffe5a200');
  g.fillStyle = moon;
  g.fillRect(454, 0, 144, 140);
  drawStar(g, 526, 66, 15);
  g.fillStyle = '#263c58';
  g.beginPath();
  g.moveTo(0, 250);
  for (let x = 0; x <= 720; x += 80) g.lineTo(x, 155 + (x % 160) * 0.7);
  g.lineTo(640, 360);
  g.lineTo(0, 360);
  g.fill();
  g.fillStyle = variant === 'desert' ? '#bd9279' : variant === 'field' ? '#577f76' : '#b7d4db';
  g.beginPath();
  g.moveTo(0, 280);
  g.bezierCurveTo(160, 214, 430, 316, 640, 238);
  g.lineTo(640, 360);
  g.lineTo(0, 360);
  g.fill();
  for (let i = 0; i < 6; i++) {
    const x = 25 + i * 117,
      y = 261 + (i % 2) * 12;
    g.fillStyle = '#6d6378';
    g.fillRect(x, y - 30, 33, 30);
    g.fillStyle = variant === 'snow' ? '#e8ecdf' : '#ae7b74';
    g.beginPath();
    g.moveTo(x - 6, y - 28);
    g.lineTo(x + 16, y - 49);
    g.lineTo(x + 40, y - 28);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffd88a';
    g.fillRect(x + 6, y - 21, 7, 10);
    g.fillRect(x + 21, y - 21, 7, 10);
  }
  if (variant === 'snow')
    for (let i = 0; i < 23; i++) {
      g.fillStyle = '#f9f6e3a0';
      g.beginPath();
      g.arc(
        (i * 137 + time * ((i % 3) + 1) * 3) % 640,
        (i * 53 + time * 13) % 360,
        1.3,
        0,
        Math.PI * 2,
      );
      g.fill();
    }
}
