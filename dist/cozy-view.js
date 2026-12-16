import { miniRect } from './town-map.js';
import { frameBudget } from './frame-budget.js';
import * as T from './assets/three.module.js';
import { createKit, board } from './cozy-kit.js';
import { plaza } from './cozy-plaza.js';
import { heightAt } from './cozy-land.js';
import { interiors } from './cozy-interiors.js';
import { createFallback } from './cozy-fallback.js';
import { dollStage } from './winter-doll.js';
import { festivalVenues, CHURCH_NAME } from './winter-map.js';
import { drawMap } from './town-map.js';
import { foldedNote } from './scene-ribbons.js';
import { firstHint, RIBBON_LOCATIONS } from './ribbon-locations.js';
import { spaces } from './scene-navigation.js';

const clamp = (v, l, h) => Math.max(l, Math.min(h, v)),
  mix = (a, b, t) => a + (b - a) * t;
const rad = Math.PI / 180,
  tau = 2 * Math.PI;
let renderer;
import { orbit } from './orbit.js';
export function createView(canvas, area) {
  const gl = document.getElementById('village-3d');
  let view,
    lost = false;
  function useMap() {
    view?.destroy();
    gl.hidden = true;
    canvas.dataset.render = 'map';
    view = createFallback(canvas, area);
    const label = document.getElementById('move-tip');
    if (label) label.textContent = '간편 지도 · 가고 싶은 곳을 눌러요';
  }
  function open() {
    if (
      document.documentElement.classList.contains('simple-map') ||
      !gl.getContext('webgl2', { antialias: true, alpha: false })
    )
      return useMap();
    try {
      renderer ??= new T.WebGLRenderer({ canvas: gl, antialias: true, alpha: false });
      gl.hidden = false;
      view = perspective(canvas, area, renderer);
      canvas.dataset.render = '3d';
    } catch (e) {
      console.error('마을 3D 초기화 오류', e);
      useMap();
    }
  }
  const onLost = (e) => {
    e.preventDefault();
    lost = true;
    useMap();
  };
  const restore = () => {
    view.destroy();
    view = null;
    lost = false;
    open();
  };
  open();
  gl.addEventListener('webglcontextlost', onLost);
  gl.addEventListener('webglcontextrestored', restore);
  return {
    draw: (f) => view.draw(f),
    pick: (x, y) => view.pick(x, y),
    pan: (x, y) => view.pan(x, y),
    yaw: () => view.yaw?.() || 0,
    swap: restore,
    center: () => view.center(),
    capture: (v) => view.capture(v),
    destroy() {
      gl.removeEventListener('webglcontextlost', onLost);
      gl.removeEventListener('webglcontextrestored', restore);
      view.destroy();
      if (lost) renderer = null;
    },
  };
}
function evening(aspect = 2) {
  return board(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h * 0.34);
    g.addColorStop(0, '#142244');
    g.addColorStop(0.38, '#3b4e8b');
    g.addColorStop(0.75, '#bb85a2');
    g.addColorStop(1, '#ffc9a1');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(527, aspect < 0.91 ? 102 : 57);
    c.scale(2 / aspect, 1);
    c.translate(-527, -57);
    const halo = c.createRadialGradient(527, 57, 0, 527, 57, 52);
    halo.addColorStop(0, '#ffc06f91');
    halo.addColorStop(1, '#f5e4c800');
    c.fillStyle = halo;
    c.fillRect(471, 2, 114, 114);
    c.beginPath();
    c.arc(527, 57, 13, 0, tau);
    c.fillStyle = '#fff4cd';
    c.fill();
    c.restore();
    for (let i = 1; i < 280; i++) {
      const x = (Math.sin(i * 9.214) + 1) * 501,
        y = (i * 193) % 150;
      c.fillStyle = i % 5 ? '#e9efffbe' : '#fff5c7';
      c.beginPath();
      c.ellipse(x, y, ((i % 7 ? 0.69 : 1.3) * 2) / aspect, i % 7 ? 0.69 : 1.3, 0, 0, tau);
      c.fill();
      if (!(i % 21)) {
        c.fillRect(x - 3, y - 0.4, 6, 0.8);
        c.fillRect(x - 0.4, y - 3, 0.8, 6);
      }
    }
  });
}
function perspective(canvas, area, renderer) {
  const scene = new T.Scene(),
    outside = area === 'plaza',
    church = area === 'church';
  const { w: W, d: D } = spaces[area],
    kit = createKit(scene, W, D);
  const camera = new T.PerspectiveCamera(50, 1, 0.1, 180),
    ray = new T.Raycaster();
  const orientation = { yaw: 0, tilt: 0 };
  let reduced = false;
  const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');
  const compass = document.getElementById('camera-center');

  scene.background = outside
    ? evening()
    : board(768, 512, (ctx, w, h) => {
        // A warm fabric backdrop frames the open side of the indoor dioramas.
        const fill = ctx.createRadialGradient(w * 0.5, h * 0.42, 30, w * 0.5, h * 0.45, w * 0.72);
        fill.addColorStop(0, church ? '#8d5d50' : '#627270');
        fill.addColorStop(0.63, church ? '#3b2942' : '#293747');
        fill.addColorStop(1, '#16192b');
        ctx.fillStyle = fill;
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 82; i++) {
          const x = w * (0.5 + 0.5 * Math.sin(9.17 * i)),
            y = h * (0.5 + 0.5 * Math.cos(2.79 * i));
          ctx.fillStyle = i % 3 ? '#ffe5c330' : '#ffcc7330';
          ctx.beginPath();
          ctx.arc(x, y, i % 7 ? 0.8 : 2.2, 0, tau);
          ctx.fill();
        }
      });
  if (outside) scene.fog = new T.Fog('#6578ad', 17.8, 68);
  scene.add(
    new T.HemisphereLight(
      outside ? '#f6f5ff' : '#ffe4bc',
      outside ? '#b2b5e0' : '#edab98',
      outside ? 1.94 : 1.78,
    ),
  );
  const sun = new T.DirectionalLight(outside ? '#ffe1bd' : '#ffe4ce', outside ? 2.04 : 1.85);
  sun.position.set(-5, 9, 7);
  scene.add(sun);
  const rim = new T.DirectionalLight('#acbfff', 0.75);
  rim.position.set(2, 3, -6);
  scene.add(rim);
  const place = outside ? plaza(kit) : { animate: interiors(area, kit) };
  const hide = kit.batch();
  // Project a ray to each note rather than letting an object in the
  // background steal taps from a foreground building, tree or gift.
  const silhouettes = (place.cover || [])
    .filter((o) => o.rx >= 1.4)
    .map((o) => {
      const base = heightAt(o.x, o.z),
        gift = o.rz === 0.92,
        tree = o.rz === 1.04;
      const slices = gift ? 5 : tree ? 5 : 1;
      const height = gift ? 3.08 : tree ? 7.7 : o.rx > 4 ? 5.4 : 4;
      const z = gift || tree ? o.z : o.z - o.rz / 2;
      const depth = gift || tree ? o.rz : o.rz / 2;
      return {
        key: o.key,
        boxes: Array.from({ length: slices }, (_, i) => {
          const width = o.rx * (1 - i / slices);
          return new T.Box3(
            new T.Vector3(o.x - width, base + (height * i) / slices, z - depth),
            new T.Vector3(o.x + width, base + (height * (i + 1)) / slices, z + depth),
          );
        }),
      };
    });
  let invisible = new Set();
  const obstruction = new T.Ray(),
    where = new T.Vector3();
  function occluded(anchor) {
    const length = camera.position.distanceTo(anchor);
    obstruction.origin.copy(camera.position);
    obstruction.direction.subVectors(anchor, camera.position).normalize();
    return silhouettes.some(
      (group) =>
        !invisible.has(group.key) &&
        group.boxes.some(
          (box) =>
            obstruction.intersectBox(box, where) &&
            where.distanceTo(camera.position) < length - 0.25,
        ),
    );
  }
  const meshes = [];
  scene.traverse((o) => {
    if ((o.isMesh || o.isSprite) && !o.userData.pass && !o.isLight) meshes.push(o);
  });
  const c = canvas.getContext('2d');
  const cast = dollStage(scene);
  const pads = new Map(),
    ribbons = RIBBON_LOCATIONS.filter((n) => n.area === area);
  const plane = new T.PlaneGeometry(1, 1);
  const shade = new T.MeshBasicMaterial({
    map: board(64, 64, (c) => {
      const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, '#1b163bbb');
      grad.addColorStop(0.43, '#2a224786');
      grad.addColorStop(1, '#1b163b00');
      c.fillStyle = grad;
      c.fillRect(0, 0, 64, 64);
    }),
    transparent: true,
    depthWrite: false,
  });
  let w = 1,
    h = 1,
    dpr = 1,
    px = 1,
    fx,
    fz,
    zoom = 1,
    frame,
    hit = [],
    minimap = null,
    quality = 1,
    budget = frameBudget();
  const floor = (x, z) => (outside ? heightAt(x, z) : 0);
  const world = (pos, lift = 0) => {
    const x = (pos.x - 0.5) * W,
      z = (pos.y - 0.5) * D;
    return new T.Vector3(x, floor(x, z) + lift, z);
  };
  function project(v) {
    const p = v.clone().project(camera);
    return {
      x: ((1 + p.x) * w) / 2,
      y: ((1 - p.y) * h) / 2,
      visible: p.z < 1 && p.z > 0 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1,
    };
  }
  function actors(list, t) {
    const keep = new Set();
    for (const p of list) {
      const key = p === frame.local ? 'self' : p.id;
      keep.add(key);
      let shadow = pads.get(key);
      if (!shadow) {
        shadow = new T.Mesh(plane, shade);
        shadow.rotation.x = -Math.PI / 2;
        shadow.scale.set(1.51, 1.02, 1);
        scene.add(shadow);
        pads.set(key, shadow);
      }
      const foot = world(p);
      cast.add(key, p, foot, {
        direction: p.direction,
        time: t,
        dt: frame.dt,
        step: p.walking ? p.phase : 0,
        walking: p.walking,
        seated: p.sitting,
        food: p === frame.local ? frame.food : '',
        sip: frame.sip,
        chapel: church,
        emotion: p.emoteUntil > Date.now() ? p.emote : '',
        snap: reduced,
      });
      shadow.visible = !p.sitting;
      shadow.position.copy(foot);
      shadow.position.y += 0.059;
      if (outside)
        shadow.rotation.x =
          -Math.PI / 2 -
          Math.atan((floor(foot.x, foot.z + 0.12) - floor(foot.x, foot.z - 0.12)) / 0.24);
    }
    cast.flush();
    for (const [id, obj] of pads)
      if (!keep.has(id)) {
        scene.remove(obj);
        pads.delete(id);
      }
  }
  function setCamera() {
    const foot = world(frame.local);
    const slim = clamp((1.05 - w / h) / 0.5, 0, 1),
      a = reduced ? 1 : 1 - Math.exp(-frame.dt / 0.164);
    const { yaw, tilt } = orientation,
      pitch = ((outside ? 25 + slim : 24 + 2 * slim) + tilt) * rad;
    const fov = outside ? 52 + 4 * slim : church ? 49 : 51;
    const f = Math.tan((fov * rad) / 2);
    const offset = outside ? 0.65 : church ? 0.737 : 0.715;
    const beta = pitch + Math.atan((2 * offset - 1) * f);
    const wide = outside ? 18.25 : church ? 16 : 12;
    const near = outside ? clamp((foot.x + 1.72) / 5.85, 0, 1) : 0;
    const target = outside ? mix(wide, 25 - near * 4.9, slim) : wide + slim * 2;
    if (fx == null) {
      fx = foot.x;
      fz = foot.z;
      zoom = target / frame.zoom;
    }
    zoom = mix(zoom, target / frame.zoom, a);
    px = (2 * f * zoom) / h;
    const follow = (v, cur, margin) => cur + (v - cur - clamp(v - cur, -margin, margin)) * a;
    fx = follow(foot.x, fx, Math.min(0.92, w * 0.042 * px));
    fz = follow(foot.z, fz, 0.35);
    // Frame the path between the tree and the parcels when the two would
    // otherwise fall on opposite sides of a portrait screen.
    const focusTree = outside ? clamp(1 - Math.hypot(foot.x - 2.71, foot.z - 3.5) / 4.2, 0, 1) : 0;
    const x = fx + slim * focusTree * 2.91 * Math.max(0, Math.cos(yaw)) ** 8,
      z = fz;
    const s = Math.sin(yaw),
      c = Math.cos(yaw);

    camera.fov = fov;
    camera.aspect = w / h;
    const reach = zoom * Math.cos(beta);
    camera.position.set(x + reach * s, foot.y + zoom * Math.sin(beta), z + reach * c);
    camera.rotation.set(-pitch, yaw, 0, 'YXZ');
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const hidden = new Set();
    // Project the camera segment into each landmark's footprint. Only
    // foreground batches crossing the avatar are ghosted, in any azimuth.
    const vx = camera.position.x - foot.x,
      vz = camera.position.z - foot.z;
    for (const ob of place.cover || []) {
      const house = ob.rz > 1.1,
        oz = ob.z - (house ? ob.rz / 2 : 0);
      const depth = house ? ob.rz / 2 + 0.22 : ob.rz === 1.04 ? 2.16 : Math.max(ob.rx, ob.rz);
      const tx = (ob.x - foot.x) / (vx || 1e-8),
        tz = (oz - foot.z) / (vz || 1e-8);
      const wx = (ob.rx + 0.29) / Math.abs(vx || 1e-8),
        wz = (depth + 0.18) / Math.abs(vz || 1e-8);
      const t = Math.max(0.012, tx - wx, tz - wz);
      if (t > Math.min(1, tx + wx, tz + wz)) continue;
      const top =
        floor(ob.x, oz) +
        (house ? 8 : ob.rz === 1.04 ? 7.9 : ob.rx < 0.4 ? 3.2 : Math.max(3, ob.rx * 4));
      if (foot.y + 0.28 + t * (camera.position.y - foot.y - 0.28) < top) hidden.add(ob.key);
    }
    hide(hidden);
    invisible = hidden;
  }
  function pill(x, y, s, style = 'label', size = 14) {
    c.save();
    c.font = '750 ' + size + 'px Pretendard,"Malgun Gothic",sans-serif';
    const width = Math.ceil(c.measureText(s).width) + 22,
      ht = size + 15;
    c.shadowColor = '#19142c4a';
    c.shadowBlur = 7;
    c.shadowOffsetY = 3;
    c.beginPath();
    c.roundRect(x - width / 2, y - ht / 2, width, ht, ht * 0.42);
    c.fillStyle =
      style === 'focus'
        ? '#ffdb8b'
        : style === 'say'
          ? '#fff6df'
          : style === 'me'
            ? '#82324bf2'
            : '#15223bee';
    c.fill();
    c.shadowColor = 'transparent';
    c.strokeStyle = style === 'me' ? '#ffd9af' : '#ffe4afaa';
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = ['say', 'focus'].includes(style) ? '#312438' : '#fff9e8';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(s, x, y + 1);
    c.restore();
    return width;
  }
  function label(id, s, x, y) {
    const width = pill(
      x,
      y,
      s,
      frame.pressed === id || frame.target === id || (id === 'journey' && frame.journeyOpen)
        ? 'focus'
        : 'label',
      w < 570 ? 13 : 14,
    );
    hit.push({ id, x, y, dx: width / 2 + 2, dy: 22 });
  }
  const booths = Object.entries(festivalVenues).map(([id, { title, x, y }]) => [
    id,
    x / 3600,
    y / 2300,
    title,
  ]);
  function drawSigns() {
    const phone = w < 630;
    const candidates = outside
      ? [
          ...booths,
          ['church', 1400 / 3600, 1202 / 2300, CHURCH_NAME],
          ['tree', 1980 / 3600, 1244 / 2300, '트리 꾸미기'],
          ['gifts', 2250 / 3600, 1389 / 2300, '예물 뽑기'],
          ['tower', 766 / 3600, 1473 / 2300, '선물탑 쌓기'],
          ['cafe', 2860 / 3600, 1367 / 2300, '코코아 카페'],
          ['market', 495 / 3600, 1381 / 2300, '군고구마 장터'],
          ['ranking', 2630 / 3600, 1347 / 2300, '순위'],
          ['view', 1728 / 3600, 429 / 2300, '전망대'],
          ['starlight', 1926 / 3600, 440 / 2300, '별빛 날리기'],
        ]
      : church
        ? [['manger', 0.13, 0.41, '구유']]
        : [
            ['hearth', 0.175, 0.641, '난롯가'],
            ['drink', 0.512, 0.56, '코코아 받기'],
            ['book', 0.731, 0.647, '책장'],
            ['games', 0.886, 0.639, '게임'],
          ];
    const local = project(world(frame.local));
    const nearBooth = frame.nearVenue;
    const maxLabel = project(world(frame.local, 2.84)).y - 50;
    let count = 0;
    for (const [id, u, v, name] of candidates) {
      if (id === frame.actionId) continue;
      if (nearBooth && nearBooth !== id && Math.abs(u - frame.local.x) * W < 4.3) continue;
      const title = id === 'journey' ? name + (frame.journeyOpen ? ' · 입장' : ' · 준비 중') : name;
      const loc = world({ x: u, y: v }),
        pt = project(loc);
      const distance = loc.distanceTo(world(frame.local));
      if (outside && distance > 16) continue;
      if (outside && festivalVenues[id] && distance > 3 && occluded(world({ x: u, y: v }, 0.51)))
        continue;
      if (
        outside &&
        id === 'tree' &&
        Math.hypot(frame.local.x * 3600 - 1980, frame.local.y * 2300 - 1166) < 176
      )
        continue;
      const edge = pt.x <= 8 || pt.x >= w - 8;
      if (edge) {
        if (!phone || (!outside && id === 'drink') || (outside && id !== 'gifts')) continue;
        if (outside && pt.x > w && pt.y > h * 0.32 && pt.y < h * 0.84)
          label(id, '예물 뽑기  ›', w - 61, h * 0.779);
        else if (!outside)
          label(
            id,
            pt.x < 0 ? '‹  ' + title : title + '  ›',
            pt.x < 0 ? 57 : w - 57,
            h * (id === 'book' ? 0.51 : 0.639),
          );
        continue;
      }
      if (!pt.visible || pt.y < h * 0.245 || pt.y > h - 57 || count >= (phone && outside ? 2 : 4))
        continue;
      const half = title.length * 7 + 13;
      const x = clamp(pt.x, half + 6, w - half - 6);
      let y = pt.y + (id === 'drink' ? -58 : 16);
      if (outside && festivalVenues[id] && Math.abs(local.x - x) < half + 34) {
        if (nearBooth && nearBooth === id) y = local.y + 59;
        else if (y < local.y) y = Math.min(y, maxLabel);
      }
      if (
        Math.abs(local.x - x) < half + 14 &&
        y < local.y + 22 &&
        y > project(world(frame.local, 2.47)).y - 26
      )
        continue;
      if (hit.some((s) => Math.abs(s.x - x) < s.dx + half && Math.abs(s.y - y) < 42)) continue;
      label(id, title, x, y);
      count++;
    }
  }
  function overlay(t, list) {
    hit = [];
    minimap = null;
    c.clearRect(0, 0, w, h);
    if (outside) {
      for (const [x, y, z] of place.skyPuffs) {
        for (let k = 0; k < 3; k++) {
          const f = (t * 0.29 + k * 0.333 + (x + 50)) % 1;
          const v = project(new T.Vector3(x + f * 0.45, y + f * 1.54, z));
          if (!v.visible) continue;
          c.globalAlpha = (1 - f) * 0.29;
          c.fillStyle = '#fff0cd';
          c.beginPath();
          c.arc(v.x, v.y, 3 + f * 6, 0, tau);
          c.fill();
        }
      }
      for (let i = 0; i < Math.round((w * h * quality) / 5600); i++) {
        const x = (((i * 307.881 + 17 * Math.sin(0.74 * t + i * 0.33)) % w) + w) % w,
          y = (i * 613.131 + t * (13 + (i % 25))) % h;
        c.globalAlpha = 0.39 + (i % 6) * 0.09;
        c.fillStyle = '#fffbf6';
        c.beginPath();
        c.arc(x, y, 0.74 + (i % 9) * 0.147, 0, tau);
        c.fill();
      }
      c.globalAlpha = 1;
    }
    if (frame.photo) return;
    if (frame.path.length) {
      c.save();
      c.globalAlpha = 0.19;
      c.strokeStyle = '#7753359c';
      c.lineWidth = 3.2;
      c.lineCap = 'round';
      c.setLineDash([0.5, 16]);
      c.beginPath();
      for (const p of [frame.local, ...frame.path]) {
        const pt = project(world(p, 0.086));
        c.lineTo(pt.x, pt.y);
      }
      c.stroke();
      c.lineWidth = 2.2;
      c.strokeStyle = '#fff3d7';
      c.stroke();
      const end = project(world(frame.path.at(-1), 0.084));
      c.setLineDash([]);
      c.beginPath();
      c.globalAlpha = 0.39;
      c.ellipse(end.x, end.y, 11, 6, 0, 0, tau);
      c.stroke();
      c.restore();
    }
    drawSigns();
    const hint = firstHint(ribbons, frame);
    for (const note of ribbons) {
      if (frame.collected.has(note.id)) continue;
      const anchor = world(
        note,
        outside ? (note.id === 'bridge' ? 0.94 : 0.65) : note.id === 'chapel-pew' ? 1.24 : 1.62,
      );
      const v = project(anchor);
      if (!v.visible || anchor.distanceTo(world(frame.local)) > (outside ? 14 : 18)) continue;
      if (outside && occluded(anchor)) continue;
      c.save();
      const glow = note === hint ? (reduced ? 0.85 : 0.66 + 0.34 * Math.sin(t * 3)) : 0.06;
      c.translate(v.x, v.y);
      foldedNote(c, 1.32 + 0.23 * glow, 0.12, glow);
      c.restore();
      hit.push({ x: v.x, y: v.y, id: 'note:' + note.id, dx: 22, dy: 22 });
    }
    const occupied = [];
    for (const p of [...list].reverse()) {
      const pt = project(world(p, p.species === 'rabbit' ? 2.86 : 2.72));
      if (!pt.visible) continue;
      const me = p === frame.local;
      const name = Array.from(p.name || '친구')
        .slice(0, 14)
        .join('');
      const caption = p.bubble
        ? Array.from(p.bubble)
            .slice(0, Math.min(23, Math.floor(w / 16)))
            .join('')
        : name;
      const margin = Math.min(w * 0.48, caption.length * 7 + 15);
      const nearTree =
        outside && !p.bubble && Math.hypot(p.x * 3600 - 1980, p.y * 2300 - 1166) < 135;
      const underAvatar = nearTree || (me && frame.nearVenue && !p.bubble);
      let y = underAvatar ? project(world(p)).y + 19 : pt.y - 12;
      const left = clamp(pt.x, margin, w - margin);
      const overlap = () =>
        occupied.some((r) => Math.abs(left - r.x) < margin + r.margin && Math.abs(y - r.y) < 29);
      if (!me) {
        for (let j = 0; j < 3 && overlap(); j++) y -= 29;
        if (!p.bubble && (overlap() || y < 72)) continue;
      }
      occupied.push({ x: left, y, margin });
      pill(left, y, caption, p.bubble ? 'say' : me ? 'me' : 'label', p.bubble ? 14 : 12);
    }
    if (frame.mini && outside && h > 275) {
      const { width, height, x, y } = miniRect(w, h);
      minimap = { x, y, width, height };
      drawMap(
        c,
        x,
        y,
        width,
        height,
        frame.local,
        frame.players,
        orientation.yaw,
        frame.collected,
        false,
        frame.journeyOpen,
      );
    }
  }
  function draw(f) {
    frame = f;
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    quality = budget(f.dt, width, height);
    const scale = Math.min(devicePixelRatio || 1, width < 820 ? 1.5 : 2);
    if (
      w !== width ||
      h !== height ||
      scale !== dpr ||
      renderer.domElement.width !== Math.floor(width * scale * quality)
    ) {
      if (outside && (w !== width || h !== height)) {
        scene.background.dispose();
        scene.background = evening(width / height);
      }
      w = width;
      h = height;
      dpr = scale;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderer.setSize(Math.floor(w * dpr * quality), Math.floor(h * dpr * quality), false);
    }
    reduced = prefersStill.matches || document.documentElement.classList.contains('still');
    const t = reduced ? 0 : f.time / 1000,
      list = [...f.players, f.local];
    setCamera();
    place.animate(t, f);
    actors(list, t);
    renderer.render(scene, camera);
    overlay(t, list);
  }
  function pick(x, y) {
    if (!frame) return null;
    if (
      minimap &&
      x >= minimap.x &&
      x <= minimap.x + minimap.width &&
      y >= minimap.y &&
      y <= minimap.y + minimap.height
    )
      return 'map';
    const sign = hit.findLast((o) => Math.abs(x - o.x) <= o.dx && Math.abs(y - o.y) <= o.dy);
    if (sign) return sign.id;
    ray.setFromCamera({ x: (x / w) * 2 - 1, y: 1 - (y / h) * 2 }, camera);
    const intersects = ray.intersectObjects(meshes, false);
    for (const { object, instanceId, point } of intersects) {
      if (!object.visible) continue;
      let ancestor = object.parent;
      while (ancestor && ancestor.visible) ancestor = ancestor.parent;
      if (ancestor) continue;
      let p = object,
        id = object.userData.ids?.[instanceId];
      while (p && !id) {
        id = p.userData.pick;
        p = p.parent;
      }
      if (id) return id;
      if (object.userData.land || point.y < 0.14)
        return { x: point.x / W + 0.5, y: point.z / D + 0.5 };
      return null;
    }
    return null;
  }
  function capture(vista = false) {
    const result = document.createElement('canvas'),
      ctx = result.getContext('2d');
    let cam = camera;
    if (vista && outside) {
      cam = new T.PerspectiveCamera(51, 1.81, 0.1, 180);
      cam.position.set(0, 12.6, -18.9);
      cam.lookAt(0, 2.6, 0.8);
      result.width = 1629;
      result.height = 900;
      renderer.setSize(result.width, result.height, false);
      hide(new Set());
    } else {
      result.width = canvas.width;
      result.height = canvas.height;
    }
    renderer.render(scene, cam);
    ctx.drawImage(renderer.domElement, 0, 0, result.width, result.height);
    if (cam === camera) ctx.drawImage(canvas, 0, 0);
    else if (frame) {
      renderer.setSize(Math.floor(w * dpr * quality), Math.floor(h * dpr * quality), false);
      draw(frame);
    }
    return result;
  }
  return {
    draw,
    pick,
    capture,
    yaw: () => orientation.yaw,
    pan(dx, dy) {
      orbit(area, orientation, dx, dy);
      compass?.style.setProperty('--north', -orientation.yaw + 'rad');
    },
    center() {
      orientation.tilt = orientation.yaw = 0;
      fx = fz = null;
      compass?.style.removeProperty('--north');
    },
    destroy() {
      scene.background?.dispose?.();
      cast.dispose();
      kit.dispose();
      shade.map.dispose();
      shade.dispose();
      plane.dispose();
      pads.clear();
      renderer.renderLists.dispose();
    },
  };
}
