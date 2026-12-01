// Coordinates are relative to the whole plaza artwork, so every screen agrees.
export const TREE_CENTER = 0.668;
export const TREE_CROP = Object.freeze({
  x: 0.545,
  y: 0.105,
  width: 0.246,
  height: 0.515,
});
export function isTreeBranch(x, y) {
  return (
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    y >= 0.145 &&
    y <= 0.576 &&
    Math.abs(x - TREE_CENTER) <= 0.009 + (y - 0.12) * 0.21
  );
}
export function treeOrnamentPoint(item, index = 0) {
  if (isTreeBranch(item?.x, item?.y)) return { x: item.x, y: item.y };
  let hash = 5381;
  for (const ch of String(item?.id || index))
    hash = Math.imul(hash, 33) ^ ch.charCodeAt(0);
  const u = (hash >>> 0) / 4294967295;
  const v = ((Math.imul(hash, 1664525) + 1013904223) >>> 0) / 4294967295;
  const y = 0.19 + Math.sqrt(u) * 0.36;
  return { x: TREE_CENTER + (v * 2 - 1) * (0.006 + (y - 0.12) * 0.18), y };
}
