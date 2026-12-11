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
      kind: 'games',
      x: 0.512, y: 0.641,
      name: '카페 게임',
      sign: { x: 0.512, y: 0.512, label: '게임 고르기', icon: 'game' },
      contains: (x, y) => x >= 0.333 && x <= 0.689 && y >= 0.26 && y <= 0.59,
    },
    {
      kind: 'games',
      x: 0.871, y: 0.637,
      name: '오락기',
      contains: (x, y) => x >= 0.829 && x <= 0.915 && y >= 0.3 && y <= 0.59,
    },
    {
      kind: 'exit',
      name: '마을 광장',
      x: 0.5, y: 0.927,
      sign: { x: 0.5, y: 0.946, label: '광장', icon: 'down' },
      contains: (x, y) => Math.abs(x - 0.5) < 0.057 && y > 0.914,
    },
  ],
};

export function createCafe(canvas, config) {
  return createWalkScene(canvas, config, cafe);
}
