import { stickVector } from './orbit.js';
// Each pointer owns one surface for its entire lifetime, including capture loss.
export function bindInput(
  canvas,
  { blocked, pick, pressed, commit, pan, steer, near, cancel, zoom, manual, interact },
) {
  const contacts = new Map(),
    keys = new Set(),
    off = [];
  const stick = document.getElementById?.('walk-stick');
  const listen = (el, key, fn, opts) => {
    el.addEventListener(key, fn, opts);
    off.push(() => el.removeEventListener(key, fn, opts));
  };
  const { cursor, touchAction } = canvas.style;
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'pointer';
  let owner = null,
    gap = 0;
  function neutral() {
    owner = null;
    stick?.classList.remove('active');
    if (stick) stick.firstElementChild.style.transform = '';
    updateKeys();
  }
  function reset() {
    const list = [...contacts.keys()],
      id = owner;
    keys.clear();
    contacts.clear();
    gap = 0;
    pressed(null);
    neutral();
    for (const n of list) if (canvas.hasPointerCapture?.(n)) canvas.releasePointerCapture(n);
    if (id != null && stick?.hasPointerCapture?.(id)) stick.releasePointerCapture(id);
  }
  function useStick(e) {
    if (e.pointerId !== owner) return;
    if (blocked() || !manual()) return reset();
    const box = stick.getBoundingClientRect(),
      radius = box.width * 0.32;
    const x = (e.clientX - box.left - box.width / 2) / radius,
      y = (e.clientY - box.top - box.height / 2) / radius;
    const k = radius / Math.max(1, Math.hypot(x, y));
    stick.firstElementChild.style.transform = 'translate(' + x * k + 'px,' + y * k + 'px)';
    const v = stickVector(x, y);
    steer(v.x, v.y);
  }
  if (stick) {
    listen(
      window,
      'pointerdown',
      (e) => {
        if (e.pointerType === 'touch') stick.classList.add('touch');
      },
      { capture: true },
    );
    listen(stick, 'pointerdown', (e) => {
      if (owner != null || e.button !== 0 || blocked() || !manual()) return;
      e.preventDefault();
      interact?.();
      canvas.focus({ preventScroll: true });
      owner = e.pointerId;
      stick.setPointerCapture(owner);
      stick.classList.add('active');
      for (const p of contacts.values()) p.drag = true;
      pressed(null);
      useStick(e);
    });
    listen(stick, 'pointermove', useStick);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      listen(stick, type, (e) => {
        if (e.pointerId === owner) neutral();
      });
  }
  const separation = () => {
    const [a, b] = contacts.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  function down(e) {
    if (e.button !== 0 || blocked()) return;
    interact?.();
    const id = e.pointerId,
      box = canvas.getBoundingClientRect(),
      x = e.clientX,
      y = e.clientY;
    canvas.setPointerCapture?.(id);
    const choice =
      contacts.size || owner != null || keys.size ? null : pick(x - box.left, y - box.top);
    contacts.set(id, {
      x,
      y,
      sx: x,
      sy: y,
      threshold: e.pointerType === 'touch' ? 12 : 6,
      choice,
      drag: false,
    });
    pressed(choice);
    if (contacts.size > 1) {
      for (const p of contacts.values()) p.drag = true;
      gap = separation();
    }
  }
  function move(e) {
    const p = contacts.get(e.pointerId);
    if (!p) return;
    if (blocked()) return reset();
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (contacts.size > 1) {
      const d = separation();
      if (contacts.size === 2 && gap > 12 && d > 12) zoom(d / gap);
      gap = d;
      return;
    }
    if (!p.drag && Math.hypot(p.x - p.sx, p.y - p.sy) > p.threshold) {
      p.drag = true;
      pressed(null);
    }
    if (p.drag && (dx || dy)) pan(dx, dy);
  }
  function abort(e) {
    if (!contacts.delete(e.pointerId)) return;
    pressed(null);
    gap = contacts.size >= 2 ? separation() : 0;
  }
  function release(e) {
    move(e);
    const p = contacts.get(e.pointerId);
    abort(e);
    if (p && !p.drag && p.choice != null && !blocked() && owner == null && !keys.size) {
      canvas.focus({ preventScroll: true });
      commit(p.choice, e.pointerType);
    }
  }
  listen(
    canvas,
    'wheel',
    (e) => {
      if (blocked() || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      zoom(Math.exp(-Math.sign(e.deltaY) * 0.12));
    },
    { passive: false },
  );
  listen(window, 'orientationchange', reset);
  listen(window, 'resize', reset);
  listen(document, 'focusin', (e) => {
    if (e.target !== canvas && keys.size) reset();
  });
  const directions = {
    w: [0, -1],
    arrowup: [0, -1],
    s: [0, 1],
    arrowdown: [0, 1],
    a: [-1, 0],
    arrowleft: [-1, 0],
    d: [1, 0],
    arrowright: [1, 0],
  };
  function updateKeys() {
    let x = 0,
      y = 0;
    for (const k of keys) {
      x += directions[k][0];
      y += directions[k][1];
    }
    if (owner == null) steer(Math.sign(x), Math.sign(y));
  }
  function keydown(event) {
    if (
      event.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      blocked() ||
      (document.activeElement !== canvas && document.activeElement !== document.body)
    )
      return;
    const key = event.key.toLowerCase();
    if (['e', 'enter', ' '].includes(key)) {
      if (document.activeElement !== canvas && key !== 'e') return;
      event.preventDefault();
      if (!event.repeat) near();
    } else if (key === 'escape') {
      if (!event.repeat) cancel();
    } else if (Object.hasOwn(directions, key)) {
      event.preventDefault();
      if (!manual() || event.repeat || keys.has(key)) return;
      interact?.();
      keys.add(key);
      if (document.activeElement !== canvas) canvas.focus({ preventScroll: true });
      updateKeys();
    }
  }
  listen(canvas, 'pointerdown', down);
  listen(canvas, 'pointermove', move);
  listen(canvas, 'pointerup', release);
  listen(canvas, 'pointercancel', abort);
  listen(canvas, 'lostpointercapture', abort);
  listen(window, 'keydown', keydown);
  listen(window, 'keyup', (event) => {
    if (keys.delete(event.key.toLowerCase())) updateKeys();
  });
  listen(window, 'blur', reset);
  listen(document, 'visibilitychange', reset);
  return {
    reset,
    destroy() {
      for (const remove of off) remove();
      reset();
      canvas.style.cursor = cursor;
      canvas.style.touchAction = touchAction;
    },
  };
}
