import { clamp, drawSheep, drawStar } from './one-button-kit.js';

export const VERSE_WORLD = Object.freeze({ width: 2400, height: 1320, viewW: 640, viewH: 440 });
export const VERSE_ZONES = [
  { name: '별빛 숲길', x: 80, y: 90, width: 650, height: 780, tint: '#7faca9' },
  { name: '우물 장터', x: 850, y: 230, width: 640, height: 830, tint: '#bd9e88' },
  { name: '목자의 들판', x: 1650, y: 120, width: 660, height: 1030, tint: '#9dab85' },
];
const objectNames = { tree: '전나무', house: '집', well: '우물', bush: '수풀', sheep: '양' };

export function createVerseMap(seed = 1) {
  let value = seed >>> 0;
  const random = () => (value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296;
  const objects = [];
  const add = (type, x, y, scale = 1, zone = -1) => {
    const object = { id: objects.length, type, x, y, scale, zone };
    objects.push(object);
    return object;
  };
  const anchors = [
    [add('tree', 240, 340, 1.05, 0), add('bush', 505, 625, 1.1, 0), add('house', 455, 300, 1, 0)],
    [
      add('well', 1160, 660, 1.1, 1),
      add('house', 1330, 405, 1.05, 1),
      add('bush', 980, 910, 1.05, 1),
    ],
    [
      add('sheep', 1920, 700, 1.25, 2),
      add('tree', 2200, 320, 1.1, 2),
      add('house', 2110, 1040, 1, 2),
    ],
  ];
  const details = [
    ['tree', 100, 235, 1.1],
    ['tree', 655, 220, 1.15],
    ['tree', 115, 575, 1.2],
    ['tree', 675, 765, 1.15],
    ['bush', 340, 790, 1.15],
    ['tree', 430, 1090, 1.2],
    ['house', 255, 1030, 1.1],
    ['tree', 710, 1110, 1.05],
    ['bush', 100, 920, 0.9],
    ['house', 960, 385, 1.05],
    ['house', 1150, 325, 0.95],
    ['house', 1450, 805, 1.1],
    ['tree', 805, 590, 1],
    ['tree', 1510, 495, 0.95],
    ['bush', 1260, 970, 1.1],
    ['house', 1135, 1130, 1.1],
    ['tree', 1510, 1160, 1.1],
    ['bush', 1500, 995, 1],
    ['tree', 1800, 320, 1.1],
    ['tree', 2330, 550, 1.1],
    ['tree', 2300, 1080, 1.2],
    ['bush', 1770, 1060, 1.2],
    ['bush', 2210, 770, 1],
    ['well', 1780, 800, 0.85],
    ['sheep', 1810, 615, 1],
    ['sheep', 2030, 580, 0.95],
    ['sheep', 2050, 780, 1],
    ['sheep', 1810, 945, 1.05],
    ['sheep', 2200, 930, 0.95],
  ];
  for (const item of details) add(...item);
  const notes = anchors.map((list, zone) => {
    const owner = list[Math.floor(random() * list.length)];
    const offsets = {
      tree: [41, -48],
      house: [53, -39],
      well: [38, -25],
      bush: [46, -26],
      sheep: [30, -19],
    };
    const [dx, dy] = offsets[owner.type];
    return {
      id: zone,
      ownerId: owner.id,
      zone,
      x: owner.x + dx * owner.scale,
      y: owner.y + dy * owner.scale,
      hitX: owner.x + (dx + 17) * owner.scale,
      hitY: owner.y + dy * owner.scale,
      scale: owner.scale,
      found: false,
      hints: 0,
      objectName: objectNames[owner.type],
    };
  });
  const flakes = Array.from({ length: 100 }, () => ({
    x: random() * 2400,
    y: random() * 1320,
    r: 1 + random() * 2,
  }));
  objects.sort((a, b) => a.y - b.y);
  return { objects, notes, flakes };
}

export function clampVerseCamera(camera) {
  camera.x = clamp(camera.x, 0, VERSE_WORLD.width - VERSE_WORLD.viewW);
  camera.y = clamp(camera.y, 0, VERSE_WORLD.height - VERSE_WORLD.viewH);
  return camera;
}
export function verseWorldPoint(clientX, clientY, rect, camera) {
  return {
    x: camera.x + ((clientX - rect.left) * VERSE_WORLD.viewW) / rect.width,
    y: camera.y + ((clientY - rect.top) * VERSE_WORLD.viewH) / rect.height,
  };
}
export function hitVerseNote(map, point, viewport = null) {
  const scaleX = viewport?.width > 0 ? viewport.width / VERSE_WORLD.viewW : 1;
  const scaleY = viewport?.height > 0 ? viewport.height / VERSE_WORLD.viewH : 1;
  return (
    map.notes
      .filter((note) => !note.found)
      .map((note) => {
        const dx = point.x - note.hitX,
          dy = point.y - note.hitY;
        // Keep the original paper hitbox and guarantee a 44 CSS-pixel finger target.
        // Resolve any overlapping targets to only the nearest exposed paper.
        return {
          note,
          distance: Math.hypot(dx * scaleX, dy * scaleY),
          inside:
            Math.hypot(dx / 1.15, dy) <= 31 * note.scale ||
            (viewport !== null && Math.abs(dx * scaleX) <= 22 && Math.abs(dy * scaleY) <= 22),
        };
      })
      .filter((item) => item.inside)
      .sort((a, b) => a.distance - b.distance)[0]?.note || null
  );
}
export const VERSE_MINIMAP = Object.freeze({ x: 492, y: 339, width: 136, height: 75 });
export function moveFromVerseMinimap(point, camera) {
  const m = VERSE_MINIMAP;
  if (point.x < m.x || point.y < m.y || point.x > m.x + m.width || point.y > m.y + m.height)
    return false;
  camera.x = ((point.x - m.x) / m.width) * VERSE_WORLD.width - VERSE_WORLD.viewW / 2;
  camera.y = ((point.y - m.y) / m.height) * VERSE_WORLD.height - VERSE_WORLD.viewH / 2;
  clampVerseCamera(camera);
  return true;
}

function shadow(g, x, y, width, height) {
  g.fillStyle = '#23384b24';
  g.beginPath();
  g.ellipse(x + 10, y + 6, width, height, -0.08, 0, Math.PI * 2);
  g.fill();
}
function tree(g) {
  shadow(g, 0, 0, 62, 17);
  g.fillStyle = '#7e6457';
  g.fillRect(-10, -32, 20, 41);
  for (let i = 0; i < 3; i++) {
    const y = -20 - i * 37,
      w = 68 - i * 13;
    g.fillStyle = ['#285551', '#32655d', '#447970'][i];
    g.beginPath();
    g.moveTo(-w, y);
    g.quadraticCurveTo(-w * 0.55, y - 26, 0, y - 77);
    g.quadraticCurveTo(w * 0.55, y - 26, w, y);
    g.quadraticCurveTo(0, y + 18, -w, y);
    g.fill();
    g.fillStyle = '#d4e8e5';
    g.beginPath();
    g.moveTo(0, y - 77);
    g.lineTo(-w * 0.54, y - 30);
    g.quadraticCurveTo(-w * 0.25, y - 22, 0, y - 35);
    g.quadraticCurveTo(w * 0.2, y - 21, w * 0.5, y - 31);
    g.closePath();
    g.fill();
  }
}
function house(g, stable = false) {
  shadow(g, 0, 0, 87, 23);
  g.fillStyle = stable ? '#a47e60' : '#b7967f';
  g.fillRect(-65, -96, 130, 101);
  g.fillStyle = '#836c63';
  g.fillRect(45, -96, 20, 101);
  g.strokeStyle = '#715e5b20';
  g.lineWidth = 1;
  for (let y = -83; y < 2; y += 12) {
    g.beginPath();
    g.moveTo(-65, y);
    g.lineTo(65, y);
    g.stroke();
  }
  g.fillStyle = '#6e626a';
  g.beginPath();
  g.moveTo(-79, -91);
  g.lineTo(0, -160);
  g.lineTo(80, -91);
  g.closePath();
  g.fill();
  g.fillStyle = '#dae8ea';
  g.beginPath();
  g.moveTo(-82, -98);
  g.lineTo(0, -167);
  g.lineTo(83, -98);
  g.lineTo(65, -100);
  g.lineTo(0, -149);
  g.lineTo(-64, -95);
  g.closePath();
  g.fill();
  g.fillStyle = '#584f51';
  g.beginPath();
  g.roundRect(-15, -51, 32, 56, [14, 14, 0, 0]);
  g.fill();
  g.strokeStyle = '#766556';
  g.lineWidth = 2;
  for (const x of [-7, 1, 9]) {
    g.beginPath();
    g.moveTo(x, -39);
    g.lineTo(x, 4);
    g.stroke();
  }
  g.fillStyle = '#dfbb77';
  g.beginPath();
  g.arc(10, -15, 2, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#4f7969';
  g.lineWidth = 7;
  g.beginPath();
  g.arc(1, -43, 10, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#bd7168';
  g.beginPath();
  g.moveTo(-8, -40);
  g.lineTo(1, -43);
  g.lineTo(10, -40);
  g.lineTo(8, -34);
  g.lineTo(1, -38);
  g.lineTo(-6, -34);
  g.closePath();
  g.fill();
  for (const x of [-44, 38]) {
    g.fillStyle = '#6b6064';
    g.fillRect(x - 11, -75, 23, 29);
    g.fillStyle = '#f1c57f';
    g.fillRect(x - 8, -72, 17, 23);
    g.strokeStyle = '#90755e';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, -72);
    g.lineTo(x, -49);
    g.moveTo(x - 8, -61);
    g.lineTo(x + 9, -61);
    g.stroke();
  }
  g.fillStyle = '#d8e4e1';
  g.beginPath();
  g.ellipse(-43, 5, 32, 10, 0, 0, Math.PI * 2);
  g.fill();
}
function well(g) {
  shadow(g, 0, 0, 53, 17);
  g.fillStyle = '#869ba2';
  g.beginPath();
  g.roundRect(-43, -33, 86, 43, 9);
  g.fill();
  g.fillStyle = '#5c7987';
  g.beginPath();
  g.ellipse(0, -29, 43, 14, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#d4dfdc';
  g.lineWidth = 7;
  g.stroke();
  g.strokeStyle = '#b6c7c9';
  g.lineWidth = 2;
  for (let y = -17; y <= 3; y += 12) {
    g.beginPath();
    g.moveTo(-39, y);
    g.lineTo(39, y);
    g.stroke();
  }
  g.fillStyle = '#81654f';
  g.fillRect(-34, -101, 8, 78);
  g.fillRect(26, -101, 8, 78);
  g.fillStyle = '#8f7461';
  g.beginPath();
  g.moveTo(-54, -97);
  g.lineTo(0, -139);
  g.lineTo(54, -97);
  g.closePath();
  g.fill();
  g.strokeStyle = '#e0ece9';
  g.lineWidth = 8;
  g.beginPath();
  g.moveTo(-54, -99);
  g.lineTo(0, -141);
  g.lineTo(54, -99);
  g.stroke();
  g.strokeStyle = '#d2b788';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, -101);
  g.lineTo(0, -41);
  g.stroke();
  g.fillStyle = '#bca27b';
  g.fillRect(-8, -47, 16, 14);
}
function bush(g) {
  shadow(g, 0, 0, 62, 14);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 24,
      y = -18 - (2 - Math.abs(i - 2)) * 7;
    g.fillStyle = i % 2 ? '#557f73' : '#436d68';
    g.beginPath();
    g.arc(x, y, 28, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#d9e9e1';
    g.beginPath();
    g.ellipse(x - 3, y - 17, 23, 9, -0.12, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#ca8176';
  for (const [x, y] of [
    [-28, -8],
    [9, -20],
    [36, -11],
  ]) {
    g.beginPath();
    g.arc(x, y, 3, 0, Math.PI * 2);
    g.fill();
  }
}
function paper(g, note, time) {
  g.save();
  g.translate(note.x, note.y + Math.sin(time * 1.7 + note.id) * 0.7);
  g.rotate(-0.08);
  g.scale(note.scale, note.scale);
  g.fillStyle = '#38495a3d';
  g.fillRect(-18, -21, 47, 41);
  g.fillStyle = '#f5deaa';
  g.fillRect(-22, -25, 46, 41);
  g.fillStyle = '#fff3d2';
  g.fillRect(-22, -25, 46, 33);
  g.fillStyle = '#d0ae77';
  g.beginPath();
  g.moveTo(13, -25);
  g.lineTo(24, -14);
  g.lineTo(13, -14);
  g.closePath();
  g.fill();
  g.strokeStyle = '#aa8a5c';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-13, -10);
  g.lineTo(13, -10);
  g.moveTo(-13, -3);
  g.lineTo(13, -3);
  g.moveTo(-13, 4);
  g.lineTo(5, 4);
  g.stroke();
  g.restore();
}
function fence(g, x, y, count = 6) {
  g.strokeStyle = '#ad9a86';
  g.lineWidth = 6;
  for (let i = 0; i < count; i++) {
    g.beginPath();
    g.moveTo(x + i * 27, y - 25);
    g.lineTo(x + i * 27, y + 3);
    g.stroke();
  }
  g.lineWidth = 4;
  for (const dy of [-19, -6]) {
    g.beginPath();
    g.moveTo(x, y + dy);
    g.lineTo(x + (count - 1) * 27, y + dy);
    g.stroke();
  }
}

function lantern(g, x, y) {
  const glow = g.createRadialGradient(x, y - 54, 4, x, y - 32, 75);
  glow.addColorStop(0, '#ffe3a34d');
  glow.addColorStop(1, '#ffe3a300');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(x, y - 32, 75, 0, Math.PI * 2);
  g.fill();
  shadow(g, x, y, 15, 5);
  g.strokeStyle = '#5e6265';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x, y - 67);
  g.stroke();
  g.fillStyle = '#53636a';
  g.fillRect(x - 11, y - 82, 22, 29);
  g.fillStyle = '#f9d798';
  g.fillRect(x - 7, y - 78, 14, 20);
  g.fillStyle = '#dbe5df';
  g.beginPath();
  g.moveTo(x - 16, y - 83);
  g.lineTo(x, y - 95);
  g.lineTo(x + 16, y - 83);
  g.closePath();
  g.fill();
}

export function drawVerseMap(
  g,
  map,
  camera,
  time,
  {
    focusNote = null,
    found = 0,
    started = false,
    quest = false,
    actors = [],
    drawActor = null,
  } = {},
) {
  const { viewW: w, viewH: h } = VERSE_WORLD;
  g.fillStyle = '#a8c2cc';
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(-camera.x, -camera.y);
  const snow = g.createLinearGradient(0, 0, 0, 1320);
  snow.addColorStop(0, '#92aebd');
  snow.addColorStop(0.5, '#aec7ce');
  snow.addColorStop(1, '#bacdcb');
  g.fillStyle = snow;
  g.fillRect(0, 0, 2400, 1320);
  for (const zone of VERSE_ZONES) {
    g.fillStyle = zone.tint + '35';
    g.beginPath();
    g.ellipse(
      zone.x + zone.width / 2,
      zone.y + zone.height / 2,
      zone.width * 0.62,
      zone.height * 0.6,
      -0.1,
      0,
      Math.PI * 2,
    );
    g.fill();
  }
  // A winding stone path connects the three districts, with branches to each landmark.
  g.strokeStyle = '#d7d8c7';
  g.lineWidth = 86;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(60, 1020);
  g.bezierCurveTo(350, 850, 600, 370, 950, 610);
  g.bezierCurveTo(1320, 810, 1550, 650, 1710, 500);
  g.bezierCurveTo(1900, 440, 2100, 750, 2340, 1150);
  g.stroke();
  g.strokeStyle = '#9cafb54a';
  g.lineWidth = 4;
  g.setLineDash([3, 20]);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = '#729eae';
  g.beginPath();
  g.ellipse(760, 260, 110, 125, -0.7, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#d7e7e7';
  g.lineWidth = 12;
  g.stroke();
  g.strokeStyle = '#b7d8df';
  g.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.ellipse(748, 225 + i * 24, 58 - i * 5, 8, -0.2, 0, Math.PI);
    g.stroke();
  }
  for (const [x, y, n] of [
    [1700, 520, 6],
    [1960, 870, 6],
    [1800, 1110, 6],
    [900, 1020, 5],
    [70, 720, 5],
  ])
    fence(g, x, y, n);
  for (const flake of map.flakes) {
    g.fillStyle = '#e5f0ed';
    g.beginPath();
    g.ellipse(flake.x, flake.y, flake.r * 2.5, flake.r, 0, 0, Math.PI * 2);
    g.fill();
  }
  for (const [x, y] of [
    [390, 470],
    [620, 610],
    [780, 770],
    [1070, 790],
    [1320, 710],
    [1630, 580],
    [2020, 970],
    [2240, 1180],
  ])
    lantern(g, x, y);
  // Small stone clusters and frozen tufts make the large map feel inhabited.
  for (let i = 0; i < map.flakes.length; i += 5) {
    const p = map.flakes[i];
    g.fillStyle = '#7d989d';
    g.beginPath();
    g.ellipse(p.x, p.y, 8, 4, -0.25, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#dce7df';
    g.beginPath();
    g.ellipse(p.x - 1, p.y - 2, 6, 2, -0.25, 0, Math.PI * 2);
    g.fill();
  }
  const scene = actors.length
    ? [...map.objects, ...actors.map((actor) => ({ ...actor, actor: true }))].sort(
        (a, b) => a.y - b.y,
      )
    : map.objects;
  for (const object of scene) {
    if (
      object.x < camera.x - 130 ||
      object.x > camera.x + w + 130 ||
      object.y < camera.y - 20 ||
      object.y > camera.y + h + 200
    )
      continue;
    if (object.actor) {
      drawActor?.(g, object);
      continue;
    }
    const note = map.notes.find((item) => item.ownerId === object.id && !item.found);
    if (note) paper(g, note, time);
    g.save();
    g.translate(object.x, object.y);
    g.scale(object.scale, object.scale);
    if (object.type === 'tree') tree(g);
    else if (object.type === 'house') house(g, object.zone === 2);
    else if (object.type === 'well') well(g);
    else if (object.type === 'bush') bush(g);
    else drawSheep(g, 0, -4, 1.6);
    g.restore();
  }
  if (focusNote && !focusNote.found) {
    g.strokeStyle = '#fff4b2';
    g.lineWidth = 3;
    g.setLineDash([5, 7]);
    g.beginPath();
    g.arc(focusNote.hitX, focusNote.hitY, 70 + Math.sin(time * 4) * 4, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
  }
  g.restore();
  const center = camera.x + w / 2;
  const district = center < 800 ? 0 : center < 1600 ? 1 : 2;
  g.fillStyle = '#173747e8';
  g.beginPath();
  g.roundRect(12, 12, 190, 36, 11);
  g.fill();
  g.fillStyle = '#fff0cc';
  g.font = '700 18px Pretendard,sans-serif';
  g.textAlign = 'left';
  g.fillText(VERSE_ZONES[district].name, 26, 36);
  g.fillStyle = '#173747e8';
  g.beginPath();
  g.roundRect(w - 136, 12, 124, 36, 11);
  g.fill();
  g.textAlign = 'center';
  g.fillStyle = '#ffe4a6';
  g.fillText(quest ? `조각 ${found} / 5` : `쪽지 ${found} / 3`, w - 74, 36);
  const m = VERSE_MINIMAP;
  g.fillStyle = '#203e4cee';
  g.beginPath();
  g.roundRect(m.x - 6, m.y - 26, m.width + 12, m.height + 32, 11);
  g.fill();
  g.fillStyle = '#e8efdf';
  g.font = '600 12px Pretendard,sans-serif';
  g.fillText(quest ? '마을 지도 · 걸어가기' : '마을 지도 · 눌러 이동', m.x + m.width / 2, m.y - 9);
  g.fillStyle = '#a2b9ba';
  g.fillRect(m.x, m.y, m.width, m.height);
  for (const zone of VERSE_ZONES) {
    g.fillStyle = zone.tint;
    g.fillRect(
      m.x + (zone.x / 2400) * m.width,
      m.y + (zone.y / 1320) * m.height,
      (zone.width / 2400) * m.width,
      (zone.height / 1320) * m.height,
    );
  }
  g.strokeStyle = '#fff1ad';
  g.lineWidth = 2;
  g.strokeRect(
    m.x + (camera.x / 2400) * m.width,
    m.y + (camera.y / 1320) * m.height,
    (w / 2400) * m.width,
    (h / 1320) * m.height,
  );
  g.fillStyle = '#173747d9';
  g.beginPath();
  g.roundRect(12, h - 45, 370, 32, 10);
  g.fill();
  g.fillStyle = '#f2ead8';
  g.font = '600 15px Pretendard,sans-serif';
  g.textAlign = 'left';
  g.fillText(
    quest
      ? '방향키·WASD · 가고 싶은 곳 누르기'
      : started
        ? '지도를 밀어 이동 · 살짝 나온 쪽지를 눌러요'
        : '세 구역을 탐험하며 숨어 있는 말씀을 찾아요',
    24,
    h - 23,
  );
}
