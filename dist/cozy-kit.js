import * as T from './assets/three.module.js';

export function board(w, h, paint) {
  const pad = document.createElement('canvas');
  pad.width = w;
  pad.height = h;
  paint(pad.getContext('2d'), w, h);
  const map = new T.CanvasTexture(pad);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function createKit(scene, W, D) {
  const shapes = new Map(),
    paints = new Map(),
    motes = [],
    owned = new Set();
  function shape(key, create) {
    if (!shapes.has(key)) shapes.set(key, create());
    return shapes.get(key);
  }
  function paint(color) {
    if (!paints.has(color)) {
      const unlit = String(color).startsWith('!');
      paints.set(
        color,
        unlit
          ? new T.MeshBasicMaterial({ color: color.slice(1) })
          : new T.MeshLambertMaterial({ color }),
      );
    }
    return paints.get(color);
  }
  function place(o, p, x, y, z) {
    o.position.set(x, y, z);
    p.add(o);
    return o;
  }
  function group(id, x = 0, y = 0, z = 0, parent = scene) {
    const o = place(new T.Group(), parent, x, y, z);
    if (id) o.userData.pick = id;
    return o;
  }
  function primitive(p, x, y, z, w, h, d, c, geometry) {
    const o = place(new T.Mesh(geometry, paint(c)), p, x, y, z);
    o.scale.set(w, h, d);
    o.userData.batch = true;
    return o;
  }
  const box = (p, x, y, z, w, h, d, c) =>
    primitive(
      p,
      x,
      y,
      z,
      w,
      h,
      d,
      c,
      shape('cube', () => new T.BoxGeometry()),
    );
  const ball = (p, x, y, z, w, h, d, c) =>
    primitive(
      p,
      x,
      y,
      z,
      w,
      h,
      d,
      c,
      shape('ball', () => new T.SphereGeometry(1, 9, 6)),
    );
  function cyl(p, x, y, z, rt, rb, h, c, n = 12) {
    const r = Math.max(rt, rb) || 1,
      f = Math.round((rt / r) * 100),
      b = Math.round((rb / r) * 100);
    return primitive(
      p,
      x,
      y,
      z,
      r,
      h,
      r,
      c,
      shape([n, f, b].join('/'), () => new T.CylinderGeometry(f / 100, b / 100, 1, n)),
    );
  }
  function bar(p, a, b, r, c) {
    const v = new T.Vector3(...a),
      end = new T.Vector3(...b),
      mid = v.clone().lerp(end, 0.5);
    const o = cyl(p, mid.x, mid.y, mid.z, r, r, v.distanceTo(end), c, 7);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.sub(v).normalize());
    return o;
  }
  const halo = board(96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    for (const [t, a] of [
      [0, 1],
      [0.12, 0.72],
      [0.39, 0.28],
      [0.7, 0.08],
      [1, 0],
    ])
      g.addColorStop(t, 'rgba(255,255,255,' + a + ')');
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  });
  owned.add(halo);
  function glow(p, x, y, z, size, color, opacity = 0.5) {
    const m = new T.SpriteMaterial({
      map: halo,
      color,
      opacity,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    const o = place(new T.Sprite(m), p, x, y, z);
    o.scale.set(size, size, 1);
    o.userData.pass = true;
    motes.push(o);
    return o;
  }
  function text(p, x, y, z, w, h, s, col, bg = null) {
    const ratio = w / h;
    const map = board(Math.ceil(100 * ratio), 100, (c, ww, hh) => {
      if (bg) {
        c.fillStyle = bg;
        c.beginPath();
        c.roundRect(0, 0, ww, hh, 12);
        c.fill();
      }
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = col;
      c.font = '800 72px Pretendard,"Malgun Gothic",sans-serif';
      c.fillText(s, ww / 2, 52, ww * 0.94);
    });
    const m = new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    return place(new T.Mesh(new T.PlaneGeometry(w, h), m), p, x, y, z);
  }
  function dynamic(o) {
    o.userData.dynamic = true;
    return o;
  }
  function batch() {
    scene.updateMatrixWorld(true);
    const batches = new Map(),
      drop = [],
      roots = new Map();
    function scan(o, pick, hide, dyn) {
      if (o.userData.hide) roots.set(o.userData.hide, o);
      pick = o.userData.pick || pick;
      hide = o.userData.hide || hide;
      dyn ||= !!o.userData.dynamic;
      if (!dyn && o.userData.batch) {
        const id = o.geometry.uuid + o.material.type;
        if (!batches.has(id)) batches.set(id, []);
        batches.get(id).push({
          matrix: o.matrixWorld.clone(),
          color: o.material.color,
          geometry: o.geometry,
          lit: !!o.material.isMeshLambertMaterial,
          pick,
          hide,
        });
        drop.push(o);
      } else if (!dyn && o.isSprite && o.material.map === halo) {
        const id = 'glow';
        if (!batches.has(id)) batches.set(id, []);
        const pos = o.getWorldPosition(new T.Vector3()),
          scale = o.getWorldScale(new T.Vector3());
        const matrix = new T.Matrix4().makeScale(scale.x, scale.y, 1).setPosition(pos);
        batches.get(id).push({
          matrix,
          color: o.material.color.clone().multiplyScalar(o.material.opacity),
          hide,
        });
        drop.push(o);
      }
      for (const child of o.children) scan(child, pick, hide, dyn);
    }
    scan(scene);
    for (const o of drop) {
      o.removeFromParent();
      if (o.isSprite) o.material.dispose();
    }
    const curtains = new Map(),
      dirty = new Set(),
      none = new T.Matrix4().makeScale(0, 0, 0);
    for (const [id, entries] of batches) {
      const first = entries[0],
        light = id === 'glow';
      const mat = light
        ? new T.MeshBasicMaterial({
            map: halo,
            transparent: true,
            blending: T.AdditiveBlending,
            depthWrite: false,
          })
        : first.lit
          ? new T.MeshLambertMaterial()
          : new T.MeshBasicMaterial();
      const mesh = new T.InstancedMesh(
        light ? new T.PlaneGeometry() : first.geometry,
        mat,
        entries.length,
      );
      mesh.userData.ids = [];
      mesh.userData.pass = light;
      entries.forEach(({ matrix, color, pick, hide }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
        mesh.userData.ids.push(pick);
        if (hide) {
          if (!curtains.has(hide)) curtains.set(hide, []);
          curtains.get(hide).push({ mesh, i, matrix });
        }
      });
      mesh.computeBoundingSphere();
      scene.add(mesh);
    }
    const veils = new Map();
    let last = new Set();
    return (hidden) => {
      if (last.size === hidden.size && [...hidden].every((k) => last.has(k))) return;
      for (const veil of veils.values()) veil.count = 0;
      for (const key of hidden) {
        for (const { mesh, i, matrix } of curtains.get(key) || []) {
          if (mesh.userData.pass) continue;
          let veil = veils.get(mesh);
          if (!veil) {
            const mat = mesh.material.clone();
            mat.transparent = true;
            mat.opacity = 0.16;
            mat.depthWrite = false;
            veil = new T.InstancedMesh(mesh.geometry, mat, mesh.count);
            veil.count = 0;
            veil.frustumCulled = false;
            veil.userData.pass = true;
            veil.raycast = () => {};
            veils.set(mesh, veil);
            scene.add(veil);
          }
          const color = new T.Color();
          mesh.getColorAt(i, color);
          veil.setMatrixAt(veil.count, matrix);
          veil.setColorAt(veil.count++, color);
          veil.instanceMatrix.needsUpdate = true;
          veil.instanceColor.needsUpdate = true;
        }
      }
      for (const [key, list] of curtains) {
        if (hidden.has(key) === last.has(key)) continue;
        if (roots.has(key)) roots.get(key).visible = !hidden.has(key);
        for (const { mesh, i, matrix } of list) {
          mesh.setMatrixAt(i, hidden.has(key) ? none : matrix);
          dirty.add(mesh);
        }
      }
      for (const m of dirty) m.instanceMatrix.needsUpdate = true;
      dirty.clear();
      last = hidden;
    };
  }
  function dispose() {
    scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry) owned.add(o.geometry);
      if (o.material)
        for (const m of [o.material].flat()) {
          owned.add(m);
          if (m.map) owned.add(m.map);
        }
    });
    for (const o of [...owned, ...shapes.values(), ...paints.values()]) o.dispose();
    owned.clear();
    scene.clear();
  }
  return { scene, W, D, box, ball, cyl, bar, glow, text, group, dynamic, batch, dispose };
}
