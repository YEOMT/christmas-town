import * as T from './assets/three.module.js';
import { createKit } from './cozy-kit.js';
import { TREE_VIEW } from './tree-layout.js';
const tau = Math.PI * 2;
export const lanterns = ['#ffb52c', '#fd5959', '#fff4b6', '#ffc351', '#7ae2db'];

export function treeStar({ glow }, p, x, y, z, r) {
  const shape = new T.Shape();
  for (let j = 0; j < 10; j++) {
    const a = (j * tau) / 10,
      s = (j % 2 ? 0.48 : 1) * r;
    shape[j ? 'lineTo' : 'moveTo'](s * Math.sin(a), s * Math.cos(a));
  }
  shape.closePath();
  const o = new T.Mesh(
    new T.ExtrudeGeometry(shape, {
      depth: 0.07,
      bevelSize: 0.045,
      bevelThickness: 0.04,
      bevelSegments: 1,
    }),
    new T.MeshBasicMaterial({ color: '#ffd467' }),
  );
  o.position.set(x, y, z);
  p.add(o);
  glow(p, x, y, z + 0.15, r * 5, '#ffc95c', 0.94);
}

export function evergreen(kit, tree) {
  const { cyl, ball, glow, bar, dynamic } = kit;
  const snow = '#eaf4ff',
    wood = '#73403d',
    gold = '#f8ae43';
  cyl(tree, 0, 0.2, 0, 0.94, 1, 0.39, wood, 18);
  cyl(tree, 0, 0.415, 0, 1, 1, 0.091, gold, 18);
  cyl(tree, 0, 0.75, 0, 0.28, 0.29, 1.19, wood);
  for (let j = 0; j < 5; j++) {
    const h = 0.81 + j * 1.18,
      r = 2.16 - j * 0.275;
    const o = cyl(tree, 0, h + 1.17, 0, 0.08, r, 2.44, j % 2 ? '#14614b' : '#105641', 14);
    o.rotation.y = 0.155 * j;
    // Layered tips end on the same scalloped skirt as each light string.
    for (let k = 0; k < 16; k++) {
      const a = (k * tau) / 16 + 0.156 * j,
        px = Math.cos(a),
        pz = Math.sin(a);
      const tip = cyl(
        tree,
        px * r * 0.79,
        h + 0.54,
        pz * r * 0.79,
        0.07,
        r * 0.236,
        1.53,
        k % 2 ? '#18634c' : '#207558',
        7,
      );
      tip.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(-px * 0.47, 1, -pz * 0.47).normalize(),
      );
      if ((k + j) % 4 === 0)
        ball(tree, px * r * 0.93, h + 0.389, pz * r * 0.93, 0.29, 0.137, 0.255, snow);
    }
    let prev;
    for (let i = 0; i <= 40; i++) {
      const a = (tau * i) / 40,
        yy = 0.216 + 0.198 * Math.cos(4 * a + j * 1.25),
        rr = r * (1.118 - yy * 0.33) + 0.05;
      const next = [Math.sin(a) * rr, h + yy, Math.cos(a) * rr];
      if (prev) bar(tree, prev, next, 0.022, '#eebe66');
      if (i < 40) {
        const color = lanterns[(i + j) % 5];
        ball(tree, ...next, 0.059, 0.059, 0.059, '!' + color);
        glow(tree, next[0], next[1], next[2] + 0.0413, 0.4661, color, 0.57);
      }
      prev = next;
    }
  }
  treeStar(kit, tree, 0, 7.96, 0, 0.595);
  return dynamic(glow(tree, 0, 7.96, 0.26, 3.2, '#ffe8a3', 0.62));
}

// Cache pixels per viewing angle and release each temporary WebGL context.
export function paintEvergreen(canvas, face = 0) {
  const surface = document.createElement('canvas');
  surface.width = canvas.width;
  surface.height = canvas.height;
  const context = surface.getContext('webgl2', { antialias: true, alpha: false });
  if (!context) return false;
  const scene = new T.Scene(),
    kit = createKit(scene);
  const { span, top } = TREE_VIEW;
  const camera = new T.OrthographicCamera(-span / 2, span / 2, top, top - span, 0.1, 26);
  const angle = (face * Math.PI) / 4;
  camera.position.set(14 * Math.sin(angle), 0, 14 * Math.cos(angle));
  camera.rotation.y = angle;
  const backdrop = new T.CanvasTexture(canvas);
  backdrop.colorSpace = T.SRGBColorSpace;
  scene.background = backdrop;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: surface, context, antialias: true, alpha: false });
    scene.add(new T.HemisphereLight('#f6f5ff', '#b2b5e0', 1.94));
    const sun = new T.DirectionalLight('#ffe1bd', 2.04),
      rim = new T.DirectionalLight('#acbfff', 0.75);
    sun.position.set(-5, 9, 7);
    rim.position.set(2, 3, -6);
    scene.add(sun, rim);
    evergreen(kit, kit.group('tree'));
    kit.batch();
    renderer.render(scene, camera);
    if (context.isContextLost()) return false;
    canvas.getContext('2d').drawImage(surface, 0, 0);
    return true;
  } catch {
    return false;
  } finally {
    kit.dispose();
    backdrop.dispose();
    renderer?.dispose();
    renderer?.forceContextLoss();
  }
}
