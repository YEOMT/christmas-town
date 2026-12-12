// The palette, editor, 3D sprite textures and map all use the same ornaments.
// Paths are in local units, centered at (0,0) with a nominal 20-unit radius.
const tau = Math.PI * 2;
export function drawTreeOrnament(c, item, x, y, radius, clock = 0, highlighted = false) {
  const color = /^#[\da-f]{6}$/i.test(item.color || '') ? item.color : '#ffc451';
  const gold = '#ffd978',
    cream = '#fff3d1',
    wine = '#9c3946',
    ink = '#572739',
    pine = '#1e7a56';
  c.save();
  c.translate(x, y);
  c.scale(radius / 20, radius / 20);
  if (clock) c.rotate(Math.sin(clock * 1.7 + x) * 0.045);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  function stroke(path, shade, width) {
    c.strokeStyle = shade;
    c.lineWidth = width;
    c.stroke(path);
  }
  function path(d, fill, line, width = 1.6) {
    const p = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (line) stroke(p, line, width);
  }
  function dot(x, y, r, fill, line, width = 1.6) {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fillStyle = fill;
    c.fill();
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = width;
      c.stroke();
    }
  }
  const glaze = c.createLinearGradient(-12, -22, 9, 21);
  glaze.addColorStop(0, '#fff3bc');
  glaze.addColorStop(0.34, color);
  glaze.addColorStop(0.72, color);
  glaze.addColorStop(1, '#a95449');
  const shine = c.createRadialGradient(-6, -9, 1, -5, -5, 25);
  shine.addColorStop(0, '#fffdf5');
  shine.addColorStop(0.26, color);
  shine.addColorStop(0.72, color);
  shine.addColorStop(1, '#aa4d57');
  const glass = (d) => path(d, glaze, cream, 1.65);
  function ribbon() {
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      glass('M0 -3 Q14 -20 20 -15 Q25 -6 21 4 Q18 9 1 2Z');
      path('M3 0 Q15 -9 20 0 Q18 6 3 0', '#781c464f');
      glass('M4 0 L17 17 L9 15 L6 21 L0 5Z');
      c.restore();
    }
    dot(0, 0, 5.5, gold, cream);
    dot(-1, -1, 2, cream);
  }
  function face(y) {
    for (const s of [-1, 1]) dot(s * 4.9, y, 1.55, ink);
    path('M-2 ' + (y + 3) + ' q2 2 4 0', null, ink, 1.5);
  }
  if (highlighted) {
    dot(0, 0, 31, '#ffedac32', cream, 1.6);
    c.setLineDash([4, 5]);
    dot(0, 0, 34, '#ffdf740f', gold, 1.4);
    c.setLineDash([]);
  }
  path('M0 -14 V-28 Q0 -34 5 -31', null, '#ffe9aa', 1.8);
  dot(0, -20, 3.5, gold, '#9b5a33', 1.1);
  c.shadowColor = '#43203299';
  c.shadowBlur = radius * 0.17;
  c.shadowOffsetY = radius * 0.07;
  switch (item.type) {
    case 'star':
      glass('M0 -23 L7 -8 23 -6 11 6 14 22 0 14 -14 22 -11 6 -23 -6 -7 -8Z');
      path('M0 -22 V1 L-22 -6 -7 -8Z M0 1 L13 21 0 14Z M0 1 L22 -6 11 6Z', '#fff2bd93');
      dot(-3, -3, 2.2, '#fffde5');
      break;
    case 'heart':
      path('M0 21 C-41 -5 -15 -30 0 -13 C15 -30 41 -5 0 21Z', shine, cream);
      path('M-14 -7 Q-12 -14 -6 -12', null, '#fff8ea', 2.8);
      break;
    case 'bell':
      dot(0, 14, 6, gold, cream);
      glass('M-18 11 Q-13 6 -13 -5 A13 13 0 0 1 13 -5 Q13 6 18 11Z');
      path('M-9 -4 Q-9 -10 -5 -11', null, cream, 3);
      path('M-18 10 L18 10 Q23 12 18 15 H-18 Q-23 12 -18 10Z', gold, cream);
      path('M-5 -18 L-12 -21 -10 -14 -2 -15 11 -20 12 -12Z', wine);
      dot(0, -16, 3, gold);
      break;
    case 'bow':
      ribbon();
      break;
    case 'cane': {
      c.rotate(0.43);
      const hook = 'M-9 22 V-10 A10 10 0 0 1 11 -10 V-6';
      path(hook, null, cream, 12);
      path(hook, null, color, 9.3);
      c.setLineDash([5, 5]);
      c.lineCap = 'butt';
      path(hook, null, '#fffcdf', 9.6);
      c.setLineDash([]);
      c.lineCap = 'round';
      c.translate(-9, 4);
      c.scale(0.48, 0.48);
      ribbon();
      break;
    }
    case 'gift':
      glass('M-17 -6 H17 V17 Q17 20 14 20 H-14 Q-17 20 -17 17Z');
      path('M-19 -10 H19 V-1 H-19Z', glaze, cream);
      path('M-3 -10 H3 V19 H-3Z', cream);
      path('M0 -10 Q-20 -14 -12 -21 Q-6 -25 0 -10 Q6 -25 12 -21 Q20 -14 0 -10Z', gold, cream, 2.1);
      break;
    case 'snow':
      for (let i = 0; i < 6; i++) {
        const d = 'M0 0V-21 M-6 -15L0 -9 6 -15';
        path(d, null, cream, 5);
        path(d, null, color, 3);
        dot(0, -21, 2.6, cream);
        c.rotate(tau / 6);
      }
      dot(0, 0, 6, cream);
      dot(0, 0, 3, color);
      break;
    case 'stocking':
      glass('M-7 -15 H14 V7 Q14 13 7 16 L-8 21 C-24 26 -25 10 -16 6 L-7 2Z');
      path('M-11 -20 H18 V-10 H-11Z', cream);
      path('M-16 6 Q-8 9 -8 21 C-23 26 -25 11 -16 6Z M14 6 Q6 7 7 16 Q14 13 14 6Z', cream);
      path('M4 -7 V3 M-1 -2 H9', null, cream, 2);
      break;
    case 'angel':
      path('M0 3 Q-24 -17 -22 1 Q-22 13 0 10 Q22 13 22 1 Q24 -17 0 3Z', '#fff9e8', gold, 2);
      glass('M0 -9 L15 18 Q0 24 -15 18Z');
      dot(0, -8, 11, gold, cream);
      dot(0, -6, 9, '#ffd5a4');
      face(-6);
      path('M-9 -19 C-9 -25 9 -25 9 -19 C9 -16 -9 -16 -9 -19Z', null, cream, 2);
      dot(0, 9, 2.8, cream);
      break;
    case 'cookie':
      path(
        'M-7 -4 C-25 -24 25 -24 7 -4 C27 -10 27 7 10 5 L15 15 C19 25 7 26 0 13 C-7 26 -19 25 -15 15 L-10 5 C-27 7 -27 -10 -7 -4Z',
        '#c57b40',
        cream,
        1.9,
      );
      face(-12);
      path('M-6 -3 L6 -3', null, color, 5);
      dot(0, 4, 2.4, color, cream, 1);
      dot(0, 10, 2.4, color, cream, 1);
      break;
    case 'wreath':
      for (let i = 0; i < 14; i++) {
        dot(0, 14, 6.8, i % 2 ? pine : '#319666', cream, 1.3);
        dot(-2, 15, i % 2 ? 2 : 3, i % 2 ? gold : color);
        c.rotate(tau / 14);
      }
      c.translate(0, -13);
      c.scale(0.68, 0.68);
      ribbon();
      break;
    default:
      dot(0, 2, 18.5, shine, cream, 1.7);
      path('M-17 3 L-10 8 -3 3 4 8 11 3 17 8', null, cream, 2.8);
      path('M-5 -19 H5 V-15 H-5Z', gold, cream, 1);
      dot(-6, -6, 3.3, '#fffaf0');
  }
  c.restore();
}
