const tau = 2 * Math.PI;
export function foldedNote(c, scale, tilt, glow) {
  c.save();
  c.scale(scale, scale);
  c.rotate(tilt);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const poly = (color, points) => {
    c.fillStyle = color;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
    c.fill();
  };
  c.fillStyle = 'rgba(55,24,44,.24)';
  c.beginPath();
  c.ellipse(0, 6, 10, 2.6, 0, 0, tau);
  c.fill();
  c.shadowColor = '#ffda7e';
  c.shadowBlur = 4 + glow * 7;
  c.fillStyle = '#ffedc3';
  c.strokeStyle = '#984536';
  c.lineWidth = 1.15;
  c.beginPath();
  c.roundRect(-10, -5.4, 20, 12.4, 1.9);
  c.fill();
  c.stroke();
  c.shadowBlur = 0;
  poly('#f2c993', [
    [-9.4, 5.8],
    [-1, -1],
    [8.9, 5.9],
  ]);
  poly('#cc835f', [
    [-10, -4.6],
    [0, 3.7],
    [10, -4.6],
  ]);
  poly('#fff9df', [
    [-9.7, -5.1],
    [0, 2],
    [9.7, -5.1],
  ]);
  poly('#b52237', [
    [-1.5, -5.5],
    [1.5, -5.5],
    [1.5, 7.5],
    [-1.5, 7.5],
  ]);
  for (const s of [-1, 1]) {
    poly('#b92139', [
      [0, -4],
      [6 * s, 2],
      [4 * s, 1],
      [3 * s, 3],
    ]);
    c.fillStyle = '#df283c';
    c.strokeStyle = '#961d37';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(0, -4);
    c.bezierCurveTo(8 * s, -15, 11 * s, -1, 0, -4);
    c.fill();
    c.stroke();
    poly('#ff8b72', [
      [1.2 * s, -5.1],
      [4.6 * s, -7.9],
      [5.4 * s, -7],
    ]);
  }
  c.fillStyle = '#f2af52';
  c.beginPath();
  c.arc(0, -4.6, 1.6, 0, tau);
  c.fill();
  c.translate(10, -9);
  c.scale(0.6 + glow * 0.5, 0.6 + glow * 0.5);
  poly('#fff8bb', [
    [0, -5],
    [1, -1],
    [4, 0],
    [1, 1],
    [0, 5],
    [-1, 1],
    [-4, 0],
    [-1, -1],
  ]);
  c.restore();
}
