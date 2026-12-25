// Preserve the normalized coordinates used by saved rooms and Firebase rules.
export const TREE_CENTER = 0.668;
export const TREE_LABELS = Object.freeze({
  star: '별',
  ball: '방울',
  heart: '하트',
  bell: '종',
  bow: '리본',
  cane: '사탕',
  gift: '선물',
  snow: '눈꽃',
  stocking: '양말',
  angel: '천사',
  cookie: '쿠키',
  wreath: '리스',
});
export const TREE_COLORS = [
  ['#ffc451', '금빛'],
  ['#f04950', '크리스마스 빨강'],
  ['#ff92ae', '장밋빛'],
  ['#ff8a41', '귤빛'],
  ['#65dabb', '민트'],
  ['#6bbafd', '하늘빛'],
  ['#b398f5', '라일락'],
  ['#fff6dc', '진주빛'],
];
export const TREE_VIEW = { span: 9.2, top: 8.94, radius: 0.34 };
const minY = 0.145,
  maxY = 0.576;
const branchWidth = (y) => 0.009 + (y - 0.12) * 0.21;
const canopyWidth = (t) => 0.42 + 1.82 * t;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export function isTreeBranch(x, y) {
  return (
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    y >= minY &&
    y <= maxY &&
    Math.abs(x - TREE_CENTER) <= branchWidth(y)
  );
}
export function treeOrnamentPoint(item, index = 0) {
  if (isTreeBranch(item?.x, item?.y)) return { x: item.x, y: item.y };
  let hash = 5381;
  for (const ch of String(item?.id || index)) hash = Math.imul(hash, 33) ^ ch.charCodeAt(0);
  const u = (hash >>> 0) / 4294967295;
  const v = ((Math.imul(hash, 1664525) + 1013904223) >>> 0) / 4294967295;
  const y = 0.19 + Math.sqrt(u) * 0.36;
  return { x: TREE_CENTER + (v * 2 - 1) * (0.006 + (y - 0.12) * 0.18), y };
}

// A saved face is a 45° turn from the old front view. Rotate back into the editor's frame.
export function treeAnchor(item, index = 0, view = 0) {
  const p = treeOrnamentPoint(item, index);
  const t = (p.y - minY) / (maxY - minY);
  const x = (canopyWidth(t) * (p.x - TREE_CENTER)) / branchWidth(p.y);
  const y = 7.17 - 6.05 * t;
  let radius = canopyWidth(t) + 0.29;
  for (let j = 0; j < 5; j++) {
    const dy = y - 0.81 - j * 1.18;
    if (dy >= -0.27 && dy < 2.5)
      radius = Math.max(radius, (2.16 - j * 0.275) * (1.11 - Math.max(0, dy) * 0.387) + 0.34);
  }
  const z = Math.sqrt(radius * radius - x * x);
  const angle = (((item?.face || 0) - (Number.isFinite(view) ? view : 0)) * Math.PI) / 4;
  return {
    x: x * Math.cos(angle) + z * Math.sin(angle),
    y,
    z: z * Math.cos(angle) - x * Math.sin(angle),
  };
}

export function branchAt(x, height, tolerance = 0.32) {
  if (!Number.isFinite(x) || !Number.isFinite(height)) return null;
  const t = clamp((7.17 - height) / 6.05, 0, 1);
  const width = canopyWidth(t);
  if (Math.abs(x) > width + tolerance || Math.abs(height - (7.17 - 6.05 * t)) > tolerance)
    return null;
  // Round inward so the serialized value is still on a branch at the two edges.
  const y = Math.round((minY + (maxY - minY) * t) * 10000) / 10000;
  const dx = Math.trunc(clamp(x / width, -1, 1) * branchWidth(y) * 10000) / 10000;
  const p = { x: Math.round((TREE_CENTER + dx) * 10000) / 10000, y };
  if (!isTreeBranch(p.x, y)) p.x -= Math.sign(dx) * 0.0001;
  return p;
}

// Test clearance in 3D, including decorations near the seam of adjacent faces.
export function openBranch(items, near = null, face = near?.face || 0) {
  const used = items.map((item, i) => treeAnchor(item, i, face));
  const target = near ? treeAnchor(near, 0, face) : { x: 0, y: 4.6 };
  const clearance = (p) =>
    used.reduce((r, o) => Math.min(r, Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z)), 1);
  if (near && clearance(target) >= 0.59) return near;
  let best = null,
    score = -Infinity;
  for (let i = 0; i <= 18; i++) {
    const h = 7.08 - i * 0.325;
    for (let col = -6; col <= 6; col++) {
      const p = branchAt(col * 0.32, h, 0);
      if (!p) continue;
      const a = treeAnchor(p);
      const distance = Math.hypot(a.x - target.x, a.y - target.y);
      const free = clearance(a);
      const s = (free >= 0.65 ? 10 : 0) + free - (near ? distance : 0.12 * distance);
      if (s > score) {
        score = s;
        best = p;
      }
    }
  }
  if (best && face) best.face = face;
  return best;
}
