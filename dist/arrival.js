import { START, WIDTH, HEIGHT, clear } from './winter-map.js';

const square = [];
for (const dy of [0, 78, -78, 156, -156]) {
  for (const dx of [0, -70, 70, -140, 140, -210, 210]) {
    const x = START.x + dx / WIDTH,
      y = START.y + dy / HEIGHT;
    if (clear(x * WIDTH, y * HEIGHT)) square.push({ x, y });
  }
}

// Run once per scene restore, before any input. A single visitor stays at
// the door. A group walks into free spaces using the normal movement code.
export function arrivalSpot(area, me, players) {
  if (area === 'plaza') {
    const apart = (a, b) => Math.hypot((a.x - b.x) * WIDTH, (a.y - b.y) * HEIGHT);
    if (apart(me, START) > 1) return null;
    const group = players.filter((p) => (p.area || 'plaza') === 'plaza');
    const arrivals = group
      .filter((p) => apart(p, START) <= 1)
      .sort((a, b) => a.joinedAt - b.joinedAt || a.id.localeCompare(b.id));
    const rank = arrivals.findIndex((p) => p.id === me.id);
    if (rank < 1) return null;
    return square.filter((p) => group.every((visitor) => apart(visitor, p) > 57))[rank - 1] || null;
  }
  const church = area === 'church';
  if (
    me.seat != null ||
    Math.abs(me.x - 0.5) > 0.001 ||
    Math.abs(me.y - (church ? 0.953 : 0.881)) > 0.001
  )
    return null;
  const occupants = players.filter((p) => p.area === area && p.seat == null);
  const arriving = occupants.filter((p) => Math.hypot(p.x - me.x, p.y - me.y) < 0.004);
  if (arriving.length < 2) return null;
  const rank = arriving
    .map((p) => p.id)
    .sort()
    .indexOf(me.id);
  if (rank < 0) return null;
  const columns = church
    ? [0.46, 0.54, 0.42, 0.58, 0.5]
    : [0.44, 0.56, 0.38, 0.62, 0.17, 0.83, 0.11, 0.89];
  const rows = church ? [0.927, 0.876, 0.825, 0.774, 0.723, 0.672] : [0.821, 0.737, 0.908, 0.653];
  const slots = rows.flatMap((y) => columns.map((x) => ({ x, y })));
  return (
    slots.filter((s) => !occupants.some((p) => Math.hypot((s.x - p.x) * 2, s.y - p.y) < 0.022))[rank] ||
    null
  );
}
