import { bindInput } from './scene-input.js';
import {
  goals,
  spaces,
  statusLabel,
  walkable,
  distance,
  planPath,
  direct,
  finitePoint,
} from './scene-navigation.js';
import { SANCTUARY_SEATS } from './sanctuary-layout.js';
import { arrivalSpot } from './arrival.js';
import { region, norm, pixels, nearbyVenue } from './winter-map.js';

function facing(dx, dy) {
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'back' : 'front';
}
const dirOf = { front: 'down', back: 'up', left: 'left', right: 'right' };
const pose = (p) => ({
  phase: 0,
  walking: false,
  sitting: false,
  bubble: '',
  direction: 'front',
  ...p,
});
const position = ({ x, y, direction }) => ({ x, y, direction });
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));

// Model and input live longer than a renderer. No network positions depend on
// projection, zoom, DPR or camera pan. Passing a view also allows deterministic
// tests of gestures and movement without a GPU.
import { heading } from './orbit.js';
export function createController(canvas, config, area, view) {
  const stick = document.getElementById?.('walk-stick');
  const { w, d, speed, start } = spaces[area];
  const local = pose({ ...config.profile, ...start, area, seat: null });
  const others = new Map();
  const scene = {
    local,
    players: [],
    area,
    path: [],
    pressed: null,
    target: null,
    label: '',
    ornaments: [],

    floors: 0,
    food: '',
    sip: 0,
    warmUntil: 0,
    photo: false,
    mini: true,
    zoom: 1,
    collected: new Set(),
    snow: true,
  };
  let live = true,
    raf,
    previousTime = null,
    previousDraw = -Infinity,
    wasPaused = false,
    lastRegion = '',
    arriving = false;
  let intent = null,
    standing = null,
    steerX = 0,
    steerY = 0,
    lastSent = null,
    sinceSend = 0,
    pressing = false;
  let resting = false,
    nearby = null;
  const executing = new Set();
  const { onInteract = () => {}, onMove = () => {} } = config;
  const paused = () => !live || document.hidden || config.isPlaying?.() || config.isPaused?.();
  const hint = (text) => live && onInteract('hint', text);
  const available = (target) =>
    target && (target.kind !== 'ribbon' || !scene.collected.has(target.value));
  const seatOf = (p) =>
    area === 'church' && Number.isInteger(p.seat) ? SANCTUARY_SEATS[p.seat] : null;
  const centered = () => {
    view.center();
    scene.zoom = 1;
  };
  function status(text = '') {
    if (text === scene.label) return;
    scene.label = text;
    config.onStatus?.(text);
  }
  function finish() {
    intent = null;
    scene.target = null;
    scene.path = [];
    status();
  }
  function cancel() {
    finish();
    steerX = steerY = 0;
    local.walking = false;
  }
  function sendMove() {
    if (local.seat != null) return;
    if (
      lastSent &&
      lastSent.x === local.x &&
      lastSent.y === local.y &&
      lastSent.direction === local.direction
    )
      return;
    sinceSend = 0;
    lastSent = position(local);
    onMove({ ...lastSent });
  }
  // Only the current intent may complete. Release the movement before calling
  // app code, which can synchronously open a modal or destroy this entire scene.
  function execute(request) {
    if (!live || paused() || request !== intent || request.phase === 'executing') return;
    const goal = request.goal;
    request.phase = 'executing';
    finish();
    if (!goal.id || !available(goal) || executing.has(goal.id)) return;
    const { kind, value } = goal;
    if (kind === 'rest') {
      input.reset();
      cancel();
      resting = true;
      local.direction = 'front';
      local.sitting = true;
      return;
    }
    if (kind === 'seat') {
      const occupied = new Set([...others.values()].map((p) => p.seat));
      if (occupied.has(value)) {
        const next = SANCTUARY_SEATS.filter((s) => !occupied.has(s.id) && s.id !== local.seat).sort(
          (a, b) => distance(area, a, goal.at) - distance(area, b, goal.at),
        )[0];
        hint(
          next
            ? '다른 분이 앉아 있어요. ' + goals.church.get('seat:' + next.id).label + '가 비었어요.'
            : '빈자리가 없어요.',
        );
        return;
      }
    }
    executing.add(goal.id);
    try {
      const result =
        kind === 'ribbon'
          ? onInteract('ribbon', { id: value, position: position(local) })
          : onInteract(kind, value);
      Promise.resolve(result)
        .catch(() => hint('연결을 확인한 뒤 다시 눌러 주세요.'))
        .finally(() => executing.delete(goal.id));
    } catch (error) {
      executing.delete(goal.id);
      throw error;
    }
  }
  function askToStand() {
    if (standing || paused()) return;
    const request = { waiting: 0 };
    standing = request;
    // Keep a replacement destination if the user taps twice while waiting.
    // The server's seat change in setPlayers, not a local guess, resumes it.
    Promise.resolve(onInteract('stand'))
      .then((ok) => {
        if (ok === false && live && standing === request && local.seat != null) {
          standing = null;
          cancel();
        }
      })
      .catch(() => {
        if (!live || standing !== request) return;
        standing = null;
        cancel();
        hint('일어설 수 없어요. 연결을 확인한 뒤 다시 눌러 주세요.');
      });
  }
  function plan(request) {
    const { goal } = request;
    if (local.seat != null) {
      // Never release the old chair on a seat-to-seat transfer. Request an
      // atomic replacement from the room and reflect only its accepted state.
      if (goal.kind === 'seat') {
        if (local.seat === goal.value) {
          finish();
          askToStand();
          return;
        }
        request.phase = 'arrived';
      } else {
        request.phase = 'stand';
        askToStand();
      }
      return;
    }
    local.sitting = false;
    if (distance(area, local, goal.at) < 0.12 && direct(area, local, goal.at)) {
      request.phase = 'arrived';
      return;
    }
    const path = planPath(area, local, goal.at);
    if (!path.length || distance(area, path.at(-1), goal.at) > 0.18) {
      finish();
      hint((goal.label || '여기') + '까지 길을 찾지 못했어요. 가까운 길에서 다시 눌러 주세요.');
      return;
    }
    scene.path = path;
    request.phase = 'moving';
  }
  function go(choice, approach = config.touchMode?.() ?? false) {
    if (!live || scene.photo || resting) return false;
    if (choice === 'oven') choice = 'market';
    const goal =
      typeof choice === 'string'
        ? goals[area].get(choice)
        : finitePoint(choice)
          ? { id: null, kind: 'walk', at: walkable(area, choice) }
          : null;
    if (!available(goal) || executing.has(goal.id)) return false;
    if (goal.id && intent?.goal.id === goal.id && intent.approach === approach) return true;
    cancel();
    if (!view.yaw?.() && canvas.dataset?.render === 'map') view.center();
    arriving = false;
    intent = { goal, phase: 'planning', approach };
    scene.target = goal.id;
    status(statusLabel(goal));
    return true;
  }
  function candidate() {
    let best = null,
      min = Infinity;
    for (const g of goals[area].values()) {
      if (!available(g)) continue;
      const d = distance(area, local, g.at);
      if (d > (g === nearby ? 1.85 : 1.55)) continue;
      const cost = d - (g === nearby ? 0.06 : 0);
      if (cost < min && direct(area, local, g.at)) {
        best = g;
        min = cost;
      }
    }
    nearby = best;
    return best;
  }
  function interactNear(expected) {
    if (scene.photo || paused() || standing || executing.size) return;
    if (resting) {
      resting = local.sitting = false;
      input.reset();
      cancel();
      return;
    }
    if (local.seat != null) return go('seat:' + local.seat, false);
    if (intent && !intent.approach && intent.goal.id) return;
    const g = candidate();
    if (typeof expected === 'string' && g?.id !== expected) return;
    if (g) go(g.id, false);
    else hint('가고 싶은 곳을 화면에서 한 번 눌러 보세요.');
  }
  function steer(x, y) {
    if (x || y) {
      if (paused() || scene.photo || resting) return;
      finish();
      if (canvas.dataset?.render === 'map') view.center();
      if (local.seat != null) return;
    }
    steerX = x;
    steerY = y;
  }
  const input = bindInput(canvas, {
    blocked: paused,
    pick: (x, y) => (scene.photo ? null : view.pick(x, y)),
    pressed: (choice) => {
      pressing = choice != null;
      scene.pressed = typeof choice === 'string' ? choice : null;
    },
    manual: () => !resting && local.seat == null && !scene.photo,
    interact: config.interact,
    commit: (choice, pointer) =>
      choice === 'map'
        ? config.openMap?.()
        : go(choice, pointer === 'touch' || (!pointer && config.touchMode?.())),
    zoom: (k) => {
      scene.zoom = clamp(
        scene.zoom * k,
        area === 'plaza' ? 0.72 : 0.86,
        area === 'plaza' ? 1.42 : 1.32,
      );
    },
    pan: (dx, dy) => view.pan(dx, dy),
    steer,
    near: interactNear,
    cancel,
  });
  function moveByKeys(step) {
    if (resting || local.seat != null) return;
    const vector = heading(steerX, steerY, view.yaw?.() || 0);
    const x = local.x + (step * vector.x) / w,
      y = local.y + (step * vector.y) / d;
    if (direct(area, local, { x, y })) {
      local.x = x;
      local.y = y;
    } else if (direct(area, local, { x, y: local.y })) local.x = x;
    else if (direct(area, local, { x: local.x, y })) local.y = y;
  }
  function follow(step) {
    // Consume exactly the available metres. A dropped frame must not cut a
    // corner through a wall, miss the end of an aisle, or skip the action.
    while (step > 0 && scene.path.length) {
      const next = scene.path[0],
        remaining = distance(area, local, next);
      if (remaining <= step) {
        local.x = next.x;
        local.y = next.y;
        step -= remaining;
        scene.path.shift();
      } else {
        local.x += ((next.x - local.x) * step) / remaining;
        local.y += ((next.y - local.y) * step) / remaining;
        break;
      }
    }
    if (!scene.path.length) intent.phase = 'arrived';
  }
  function animate(p, x, y) {
    const dx = (p.x - x) * w,
      dy = (p.y - y) * d,
      len = Math.hypot(dx, dy);
    p.walking = len > 0.0001 && !p.sitting;
    if (p.walking) {
      p.direction = facing(dx, dy);
      p.phase = (p.phase + len * 4.25) % (Math.PI * 2);
    }
    p.dir = dirOf[p.direction] || 'down';
  }
  function update(dt) {
    const { x, y, walking } = local;
    sinceSend += dt;
    if (standing && (standing.waiting += dt) > 9) {
      standing = null;
      cancel();
      hint('자리 변경이 지연되고 있어요. 연결을 확인한 뒤 다시 눌러 주세요.');
    }
    if (intent?.phase === 'planning') plan(intent);
    const step = dt * speed * (area !== 'church' && scene.warmUntil > Date.now() ? 1.15 : 1);
    if (intent?.phase === 'moving') follow(step);
    else if (steerX || steerY) moveByKeys(step);
    animate(local, x, y);
    if (local.walking && !walking) config.onWalk?.();
    if (
      (local.walking && sinceSend >= 0.12) ||
      (walking && !local.walking) ||
      intent?.phase === 'arrived'
    )
      sendMove();
    if (!live) return;
    if (area === 'plaza') {
      const p = pixels(local),
        name = region(p.x, p.y);
      if (name !== lastRegion) {
        lastRegion = name;
        onInteract('region', name);
      }
    }
    if (intent?.phase === 'arrived' && !pressing) {
      if (intent.approach && intent.goal.id) {
        nearby = intent.goal;
        finish();
      } else execute(intent);
    }
  }
  function say(id, text, duration = 4500) {
    const actor = id === local.id ? local : others.get(id);
    if (!actor) return;
    actor.bubble = Array.from(String(text || ''))
      .slice(0, 42)
      .join('');
    actor.bubbleUntil = Date.now() + duration;
  }
  function tick(time) {
    if (!live) return;
    const dt = previousTime == null ? 0 : clamp((time - previousTime) / 1000, 0, 0.25);
    previousTime = time;
    const frozen = paused();
    if (stick) {
      const hide = !!(frozen || scene.photo || resting || local.seat != null);
      if (stick.hidden !== hide) stick.hidden = hide;
    }
    if (frozen && !wasPaused) {
      input.reset();
      if (local.walking) sendMove();
      local.walking = false;
    }
    wasPaused = frozen;
    if (!frozen) update(dt);
    if (!live) return;
    const hidden = frozen || scene.photo;
    const action =
      hidden || intent || executing.size || standing
        ? null
        : resting || local.seat != null
          ? { id: 'stand', kind: 'stand' }
          : candidate();
    scene.actionId = config.onAction ? action?.id : null;
    config.onAction?.(action, hidden);
    // Keep a low-frequency glimpse of the town while the wardrobe/menu is
    // open. Wake immediately when it closes, including on a small phone.
    if (!document.hidden && !config.isPlaying?.() && (!frozen || time - previousDraw >= 120)) {
      const elapsed = Math.min(0.25, (time - previousDraw) / 1000);
      previousDraw = time;
      const now = Date.now();
      scene.sip = scene.eatAt ? Math.sin(Math.PI * clamp((now - scene.eatAt) / 1000, 0, 1)) : 0;
      if (local.bubbleUntil <= now) local.bubble = '';
      local.dir = dirOf[local.direction] || 'down';
      for (const p of others.values()) {
        const { x, y } = p;
        const k = 1 - Math.exp(-elapsed * 13);
        p.x += (p.tx - x) * k;
        p.y += (p.ty - y) * k;
        animate(p, x, y);
        if (!p.walking && p.face) {
          p.direction = p.face;
          p.dir = dirOf[p.face];
        }
        if (p.bubbleUntil <= now) p.bubble = '';
      }
      scene.time = time;
      scene.dt = dt;
      scene.state = config.getState?.();
      scene.nearVenue = area === 'plaza' && nearbyVenue(local);
      scene.journeyOpen = !!config.isJourneyOpen?.();
      view.draw(scene);
    }
    if (live) raf = requestAnimationFrame(tick);
  }
  function setPosition(p) {
    if (!finitePoint(p)) return;
    input.reset();
    resting = false;
    nearby = null;
    cancel();
    const seat = seatOf(p);
    const at = seat || walkable(area, p);
    Object.assign(local, {
      x: at.x,
      y: at.y,
      seat: seat?.id ?? null,
      sitting: !!seat,
      direction: p.direction || (area === 'plaza' ? 'front' : 'back'),
    });
    standing = null;
    arriving = !seat;
    lastSent = null;
    centered();
  }
  function setPlayers(players = []) {
    const present = new Set();
    for (const row of players) {
      if (!row?.id || !finitePoint(row) || (row.area || 'plaza') !== area) continue;
      const seat = seatOf(row);
      if (row.id === local.id) {
        local.instrument = row.instrument;
        if ((seat?.id ?? null) !== local.seat) {
          const at = seat || walkable(area, row);
          local.x = at.x;
          local.y = at.y;
          local.seat = seat?.id ?? null;
          local.sitting = !!seat;
          local.direction = row.direction || 'back';
          standing = null;
          if (intent?.phase === 'stand' && !seat) intent.phase = 'planning';
          else cancel();
        }
        continue;
      }
      present.add(row.id);
      const at = seat || row;
      const actor = others.get(row.id) || pose({ x: at.x, y: at.y });
      const snap = !!seat || actor.sitting || distance(area, actor, at) > 4;
      const fresh = row.emote && row.emoteUntil > Date.now() && actor.emoteUntil !== row.emoteUntil;
      Object.assign(actor, row, {
        x: snap ? at.x : actor.x,
        y: snap ? at.y : actor.y,
        tx: at.x,
        ty: at.y,
        sitting: !!seat,
        seat: seat?.id ?? null,
        face: row.direction,
      });
      others.set(row.id, actor);
      if (fresh) say(row.id, row.emote, 3500);
    }
    for (const id of others.keys()) if (!present.has(id)) others.delete(id);
    scene.players = [...others.values()];
    if (arriving) {
      arriving = false;
      const slot = arrivalSpot(area, local, players);
      if (slot && !intent && !steerX && !steerY) go(slot);
    }
  }
  raf = requestAnimationFrame(tick);
  return {
    go,
    interact: interactNear,
    center: centered,
    resetInput: input.reset,
    swapRenderer() {
      input.reset();
      view.swap?.();
      centered();
    },
    zoomBy(delta) {
      scene.zoom = clamp(
        scene.zoom * Math.pow(1.19, delta),
        area === 'plaza' ? 0.72 : 0.86,
        area === 'plaza' ? 1.42 : 1.32,
      );
    },
    snapshot: () => ({
      x: local.x,
      y: local.y,
      direction: local.direction,
      zoom: scene.zoom,
      yaw: view.yaw?.() || 0,
    }),
    cancel,
    say,
    setPosition,
    setPlayers,
    capture: (vista = false) => view.capture(vista),
    walkTo: (x, y) => area === 'plaza' && go(norm(x, y)),
    getPoint: () => (area === 'plaza' ? pixels(local) : position(local)),
    setProfile(next) {
      Object.assign(local, next);
      others.delete(local.id);
    },
    setZoom(value) {
      scene.zoom = clamp(Number(value) || 1, 0.56, 1.8);
    },
    setMini(value) {
      scene.mini = !!value;
    },
    setPhoto(value) {
      scene.photo = !!value;
      if (value) {
        cancel();
        input.reset();
      }
    },
    setFood(food, eatAt = 0, warmUntil = 0) {
      Object.assign(scene, { food, eatAt, warmUntil });
    },
    setDecorations(value) {
      scene.ornaments = Array.isArray(value) ? value.slice(-120) : [];
    },
    setFloors(value) {
      scene.floors = value;
    },

    setCollectedRibbons(ids) {
      scene.collected = new Set(ids);
      if (intent && !available(intent.goal)) finish();
    },
    setSnow(value) {
      scene.snow = !!value;
    },
    emote(text) {
      local.emote = text;
      local.emoteUntil = Date.now() + 3500;
      say(local.id, text, 3500);
    },
    destroy() {
      config.onAction?.(null, true);
      if (!live) return;
      live = false;
      cancelAnimationFrame(raf);
      input.destroy();
      cancel();
      others.clear();
      view.destroy();
    },
  };
}
