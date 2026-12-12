import { createWalkScene } from './village.js';

// Coordinates line up with the counter, the little cabinet on the right and
// the open front edge of the rug in this room's background plate.
const cafe = {
  area: 'cafe',
  art: new URL('./art/cafe-evening.webp', import.meta.url).href,
  start: { x: 0.5, y: 0.881 },
  residents: [],
  walkable(x, y) {
    return { x: Math.max(0.06, Math.min(0.94, x)), y: Math.max(0.61, Math.min(0.96, y)) };
  },
  places: [
    {
      kind: 'drink',
      x: 0.512,
      y: 0.641,
      name: '코코아 받기',
      sign: { x: 0.512, y: 0.512, label: '코코아 받기', icon: 'mug' },
      contains: (x, y) => x >= 0.333 && x <= 0.689 && y >= 0.26 && y <= 0.59,
    },
    {
      kind: 'games',
      x: 0.871,
      y: 0.637,
      name: '오락기',
      sign: { x: 0.884, y: 0.462, label: '게임', icon: 'game' },
      contains: (x, y) => x >= 0.829 && x <= 0.915 && y >= 0.3 && y <= 0.59,
    },
    ...[0.276, 0.724].map((x) => ({
      kind: 'chair',
      x: x - 0.068,
      y: 0.806,
      name: '앉기',
      sign: { x, y: 0.723, label: '앉기', icon: 'down' },
      contains: (a, b) => Math.abs(a - x) < 0.043 && b > 0.74 && b < 0.87,
    })),
    {
      kind: 'hearth',
      x: 0.175,
      y: 0.679,
      name: '벽난로',
      sign: { x: 0.166, y: 0.5, label: '불가에 앉기', icon: 'down' },
      contains: (x, y) => x > 0.05 && x < 0.29 && y > 0.24 && y < 0.62,
    },
    {
      kind: 'book',
      x: 0.74,
      y: 0.645,
      name: '말씀 수첩',
      sign: { x: 0.739, y: 0.343, label: '책장', icon: 'down' },
      contains: (x, y) => x > 0.694 && x < 0.826 && y > 0.29 && y < 0.595,
    },
    {
      kind: 'exit',
      name: '마을 광장',
      x: 0.5,
      y: 0.927,
      sign: { x: 0.5, y: 0.946, label: '광장', icon: 'down' },
      contains: (x, y) => Math.abs(x - 0.5) < 0.057 && y > 0.914,
    },
  ],
};

export function createCafe(canvas, config) {
  return createWalkScene(canvas, config, cafe);
}
