// Shared silhouette for the fallback actor and the accessible food control.
export function drawSnack(c, kind, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  function oval(x, y, w, h, color, a = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, a, 0, Math.PI * 2);
    c.fill();
  }
  function box(x, y, w, h, r, col) {
    c.fillStyle = col;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  if (kind === 'cocoa') {
    c.strokeStyle = '#ff6651';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(9, 1, 6, 0, Math.PI * 2);
    c.stroke();
    box(-12, -8, 23, 20, 6, '#d7283c');
    oval(-0.5, -7, 11.5, 5, '#ffdfa0');
    oval(-0.5, -7, 9, 3.7, '#743921');
    box(-6, -10, 6, 4, 2, '#fff4e1');
    box(2, -9, 4, 4, 1, '#fff4e1');
    oval(-0.5, 4, 3, 3, '#ffdd8b');
  } else {
    for (const d of [-1, 1]) {
      oval(d * 5, -6, 6, 11, '#8e3964', 0.28 * d);
      oval(d * 7, -13, 5, 3, '#ffc448', 0.23 * d);
    }
    box(-11, -2, 22, 16, 2, '#da8540');
    box(-12, -4, 24, 5, 1, '#ffca75');
    oval(0, 7, 4, 4, '#fff2b9');
  }
  c.strokeStyle = '#fff7dd';
  c.lineWidth = 1.7;
  for (const d of [-4, 3]) {
    c.beginPath();
    c.moveTo(d, -17);
    c.bezierCurveTo(d + 4, -20, d - 4, -21, d, -25);
    c.stroke();
  }
  c.restore();
}
