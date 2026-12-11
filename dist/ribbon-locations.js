// The note is drawn at x/y. Its approach point is on the walkable floor.
export const RIBBON_LOCATIONS = Object.freeze([
  { id: 'snow-lamp', area: 'plaza', title: '눈길의 가로등', x: 0.073, y: 0.835, at: { x: 0.105, y: 0.831 } },
  { id: 'church-flower', area: 'plaza', title: '교회 앞 꽃상자', x: 0.445, y: 0.613, at: { x: 0.445, y: 0.687 } },
  { id: 'snow-path', area: 'plaza', title: '트리 뒤 눈길', x: 0.807, y: 0.636, at: { x: 0.805, y: 0.69 } },
  { id: 'chapel-window', area: 'church', title: '예배당 왼쪽 창가', x: 0.081, y: 0.552, at: { x: 0.093, y: 0.687 } },
  { id: 'chapel-pew', area: 'church', title: '오른쪽 장의자 곁', x: 0.89, y: 0.854, at: { x: 0.904, y: 0.885 } },
  { id: 'cafe-book', area: 'cafe', title: '카페 책장 곁', x: 0.78, y: 0.558, at: { x: 0.786, y: 0.696 } },
].map((point) => Object.freeze({ ...point, at: Object.freeze(point.at) })));
