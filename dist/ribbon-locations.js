// Drawing and approach points share the scene's normalized coordinates.
function plaza(id, title, x, y) {
  return { id, area: 'plaza', title, x, y: +(y - 0.022).toFixed(3), at: { x, y } };
}
export const RIBBON_LOCATIONS = Object.freeze(
  [
    plaza('snow-lamp', '눈길의 가로등', 0.19, 0.767),
    plaza('church-flower', '교회 앞 꽃상자', 0.31, 0.534),
    plaza('snow-path', '트리 뒤 눈길', 0.642, 0.473),
    plaza('tent', '동방박사 캠프', 0.126, 0.368),
    plaza('hill', '베들레헴 언덕', 0.507, 0.176),
    plaza('pasture', '목자의 들판', 0.846, 0.359),
    plaza('workshop', '선물 공방', 0.238, 0.655),
    plaza('bridge', '눈꽃다리', 0.5, 0.816),
    {
      id: 'chapel-window',
      area: 'church',
      title: '왼쪽 스테인드글라스',
      x: 0.069,
      y: 0.622,
      at: { x: 0.121, y: 0.65 },
    },
    {
      id: 'chapel-pew',
      area: 'church',
      title: '오른쪽 장의자 곁',
      x: 0.786,
      y: 0.761,
      at: { x: 0.807, y: 0.809 },
    },
    {
      id: 'chapel-manger',
      area: 'church',
      title: '구유 전시 옆',
      x: 0.135,
      y: 0.382,
      at: { x: 0.159, y: 0.415 },
    },
    {
      id: 'cafe-book',
      area: 'cafe',
      title: '카페 책장 곁',
      x: 0.78,
      y: 0.558,
      at: { x: 0.786, y: 0.696 },
    },
  ].map((point) => Object.freeze({ ...point, at: Object.freeze(point.at) })),
);

const noteIds = new Set(RIBBON_LOCATIONS.map(({ id }) => id));
// Personal discoveries are append-only. Two readers can collect the same verse
// simultaneously without overwriting each other or advancing the group twice.
export function sharedRibbons(ribbons = {}) {
  const found = {};
  for (const [playerId, notes] of Object.entries(ribbons || {})) {
    for (const [id, note] of Object.entries(notes || {})) {
      if (!noteIds.has(id) || note?.location !== id || note.ownerId !== playerId) continue;
      const first = found[id];
      if (
        !first ||
        note.earnedAt < first.earnedAt ||
        (note.earnedAt === first.earnedAt && note.ownerId < first.ownerId)
      )
        found[id] = note;
    }
  }
  return found;
}
export function firstHint(notes, frame) {
  if (frame.collected.size) return;
  let best,
    dist = Infinity;
  for (const n of notes) {
    const d = Math.hypot(n.x - frame.local.x, n.y - frame.local.y);
    if (d < dist) {
      best = n;
      dist = d;
    }
  }
  return best;
}
