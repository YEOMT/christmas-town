// One input layer for all renderers. Resolve a tap before the camera can
// move, and only commit the stored target when the same finger is released.
export function bindInput(canvas, { blocked, pick, pressed, commit, pan, steer, near, cancel }) {
  let primary = null;
  const contacts = new Set(),
    keys = new Set(),
    off = [];
  const listen = (element, name, handler) => {
    element.addEventListener(name, handler);
    off.push(() => element.removeEventListener(name, handler));
  };
  const { cursor, touchAction } = canvas.style;
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'pointer';
  function clearPress() {
    primary = null;
    pressed(null);
  }
  function reset() {
    clearPress();
    for (const id of contacts) if (canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
    contacts.clear();
    keys.clear();
    steer(0, 0);
  }
  function down(event) {
    if (event.button !== 0 || blocked()) return;
    const id = event.pointerId;
    contacts.add(id);
    canvas.setPointerCapture?.(id);
    if (contacts.size !== 1 || event.isPrimary === false) return clearPress();
    const box = canvas.getBoundingClientRect();
    const { clientX: x, clientY: y } = event;
    const choice = pick(x - box.left, y - box.top);
    primary = {
      id,
      x,
      y,
      lastX: x,
      lastY: y,
      choice,
      drag: false,
      threshold: event.pointerType === 'touch' ? 12 : 6,
    };
    pressed(choice);
  }
  function move(event) {
    if (!primary || primary.id !== event.pointerId) return;
    if (blocked()) return clearPress();
    const p = primary;
    for (const sample of [...(event.getCoalescedEvents?.() || []), event]) {
      const { clientX: x, clientY: y } = sample;
      if (!p.drag && Math.hypot(x - p.x, y - p.y) > p.threshold) {
        p.drag = true;
        pressed(null);
      }
      if (p.drag) {
        if (x !== p.lastX || y !== p.lastY) pan(x - p.lastX, y - p.lastY);
        p.lastX = x;
        p.lastY = y;
      }
    }
  }
  function release(event) {
    move(event);
    contacts.delete(event.pointerId);
    if (!primary || primary.id !== event.pointerId) return;
    const { choice, drag } = primary;
    clearPress();
    if (!drag && choice != null && !blocked()) {
      canvas.focus({ preventScroll: true });
      keys.clear();
      steer(0, 0);
      commit(choice);
    }
  }
  function abort(event) {
    contacts.delete(event.pointerId);
    if (primary?.id === event.pointerId) clearPress();
  }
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
    steer(Math.sign(x), Math.sign(y));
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
      if (keys.has(key)) return;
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
