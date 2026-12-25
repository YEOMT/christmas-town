import {
  treeAnchor,
  branchAt,
  openBranch,
  TREE_VIEW,
  TREE_COLORS,
  TREE_LABELS,
} from './tree-layout.js';
import { drawTreeOrnament } from './tree-art.js';
import { paintEvergreen } from './tree-model.js';
import { winterNight, flatEvergreen } from './tree-winter.js';

export function treeStudio(count, selection) {
  const types = Object.entries(TREE_LABELS)
    .map(
      ([v, label]) =>
        `<button class="tree-piece" type="button" data-key="type" data-value="${v}" aria-pressed="${selection.type === v}"><canvas width="96" height="96" aria-hidden="true"></canvas>${label}</button>`,
    )
    .join('');
  const colors = TREE_COLORS.map(
    ([v, label]) =>
      `<button type="button" data-key="color" data-value="${v}" title="${label}" aria-label="${label}" aria-pressed="${selection.color === v}" style="--tint:${v}"></button>`,
  ).join('');
  return `<div class="tree-studio">
  <div class="tree-stage">
    <canvas id="tree-placement" class="tree-placement" tabindex="0" role="img" aria-label="장식할 가지를 누르거나 방향키로 위치를 정할 수 있어요."></canvas>
    <span class="tree-total">장식 <strong id="tree-count">${count}</strong>개</span>
    <button type="button" id="tree-zoom" aria-pressed="false">＋ 확대</button>
    <button type="button" class="tree-turn" data-turn="-1" aria-label="트리 왼쪽으로 돌리기">‹</button>
    <button type="button" class="tree-turn" data-turn="1" aria-label="트리 오른쪽으로 돌리기">›</button>
    <span id="tree-face" aria-live="polite">앞면</span>
  </div>
  <section class="tree-palette" aria-label="장식 고르기">
    <div class="tree-choices" role="group" aria-label="모양">${types}</div>
    <div class="tree-swatches" role="group" aria-label="색깔">${colors}</div>
    <div class="tree-placement-row">
      <p id="tree-placement-hint" role="status">장식을 고르고 가지를 눌러요.</p>
      <button type="button" id="tree-gap">빈자리 찾기</button>
    </div>
    <div class="tree-actions">
      <button type="button" id="tree-done" class="btn soft">광장에서 보기</button>
      <button type="button" id="hang" class="btn gold" disabled>이 가지에 달기</button>
    </div>
  </section>
 </div>`;
}

const SIZE = 960;
const { span, top, radius } = TREE_VIEW;
const unit = SIZE / span;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cached = new Map();
const faces = ['앞면', '오른쪽 앞', '오른쪽', '오른쪽 뒤', '뒷면', '왼쪽 뒤', '왼쪽', '왼쪽 앞'];
function backdrop(face) {
  if (cached.has(face)) return cached.get(face);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d');
  winterNight(c, SIZE);
  const use3D =
    document.getElementById('village')?.dataset.render !== 'map' && paintEvergreen(canvas, face);
  if (!use3D) flatEvergreen(c, SIZE / 2, unit * top, unit);
  canvas.dataset.render = use3D ? '3d' : 'map';
  cached.set(face, canvas);
  return canvas;
}
export function createTreeEditor(canvas, { decorations = [], selection, onPick = () => {} }) {
  const ctx = canvas.getContext('2d');
  const root = canvas.closest('.tree-studio');
  let face = 0,
    image = backdrop(face);
  canvas.dataset.render = image.dataset.render;
  canvas.width = canvas.height = SIZE;
  let items = decorations,
    look = { ...selection },
    chosen = null;
  let zoom = 1,
    left = 0,
    up = 0,
    drag = null,
    preview = null;
  const zoomButton = root.querySelector('#tree-zoom');
  const gap = root.querySelector('#tree-gap');
  const previews = [...root.querySelectorAll('.tree-piece')];
  const events = new AbortController();
  function listen(el, type, fn) {
    el.addEventListener(type, fn, { signal: events.signal });
  }
  function icons() {
    for (const b of previews) {
      const c = b.querySelector('canvas').getContext('2d');
      c.clearRect(0, 0, 96, 96);
      drawTreeOrnament(c, { type: b.dataset.value, color: look.color }, 48, 52, 34);
    }
  }
  const screen = (item, i) => {
    const p = treeAnchor(item, i, face);
    return { x: SIZE / 2 + p.x * unit, y: (top - p.y) * unit, z: p.z };
  };
  function focus(item) {
    const { x, y } = item ? screen(item) : { x: SIZE / 2, y: SIZE / 2 };
    const side = SIZE / zoom;
    left = clamp(x - side / 2, 0, SIZE - side);
    up = clamp(y - side / 2, 0, SIZE - side);
  }
  function paint() {
    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-left, -up);
    ctx.drawImage(image, 0, 0);
    for (let i = 0; i < items.length; i++) {
      const p = screen(items[i], i);
      if (p.z <= 0.01) continue;
      drawTreeOrnament(ctx, items[i], p.x, p.y, unit * radius);
    }
    if (preview || chosen) {
      const p = screen(preview || chosen);
      drawTreeOrnament(ctx, look, p.x, p.y, unit * radius, 0, true);
    }
    ctx.restore();
  }
  function pick(point, auto = false) {
    if (!point) {
      chosen = null;
      paint();
      onPick(null, '초록 가지를 눌러 주세요.');
      return;
    }
    if (face) point.face = face;
    const free = openBranch(items, point, face);
    chosen = free;
    const msg = auto
      ? '여기에 달아 볼까요?'
      : point === free
        ? '다른 가지도 눌러 보세요.'
        : '가까운 빈자리를 골랐어요.';
    if (zoom > 1 && (auto || point !== free)) focus(chosen);
    paint();
    onPick(chosen, msg);
  }
  function aim(e) {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) * SIZE) / (r.width * zoom) + left;
    const y = ((e.clientY - r.top) * SIZE) / (r.height * zoom) + up;
    return branchAt((x - SIZE / 2) / unit, top - y / unit);
  }
  for (const button of root.querySelectorAll('[data-turn]'))
    listen(button, 'click', () => {
      face = (face + Number(button.dataset.turn) + 8) % 8;
      image = backdrop(face);
      root.querySelector('#tree-face').textContent = faces[face];
      chosen = preview = drag = null;
      focus(null);
      paint();
      onPick(null, '장식을 고르고 가지를 눌러요.');
    });
  listen(gap, 'click', () => {
    const point = openBranch(chosen ? [...items, chosen] : items, null, face);
    pick(point, true);
  });
  listen(zoomButton, 'click', () => {
    zoom = zoom === 1 ? 1.65 : 1;
    focus(chosen);
    paint();
    zoomButton.textContent = zoom === 1 ? '＋ 확대' : '－ 전체';
    zoomButton.setAttribute('aria-pressed', String(zoom !== 1));
  });
  listen(canvas, 'pointerdown', (e) => {
    if (e.button || !e.isPrimary) return;
    canvas.setPointerCapture?.(e.pointerId);
    drag = e.pointerId;
  });
  listen(canvas, 'pointermove', (e) => {
    if (drag !== e.pointerId) return;
    const p = aim(e);
    if (!p) return;
    preview = p;
    paint();
  });
  listen(canvas, 'pointerup', (e) => {
    if (drag !== e.pointerId) return;
    drag = null;
    preview = null;
    pick(aim(e));
  });
  listen(canvas, 'pointercancel', () => {
    drag = null;
    preview = null;
    paint();
  });
  listen(canvas, 'keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' '].includes(e.key)) return;
    e.preventDefault();
    if (!chosen) return pick(openBranch(items, null, face), true);
    const { x, y } = treeAnchor(chosen, 0, face);
    const p = branchAt(
      x + (e.key === 'ArrowLeft' ? -0.23 : e.key === 'ArrowRight' ? 0.23 : 0),
      y + (e.key === 'ArrowDown' ? -0.23 : e.key === 'ArrowUp' ? 0.23 : 0),
    );
    if (!p) return;
    if (face) p.face = face;
    if (zoom > 1) focus(p);
    pick(p);
  });
  icons();
  paint();
  return {
    setDecorations(value) {
      const next = Array.isArray(value) ? value : [];
      if (items.length === next.length && items.every((d, i) => d.id === next[i].id)) return;
      items = next;
      paint();
    },
    setSelection(value) {
      look = { ...value };
      icons();
      paint();
    },
    clear() {
      chosen = null;
      paint();
    },
    destroy() {
      events.abort();
    },
  };
}
