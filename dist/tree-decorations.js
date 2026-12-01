import {
  isTreeBranch,
  treeOrnamentPoint,
  TREE_CROP,
  TREE_CENTER,
} from "./tree-layout.js";

export const BARE_PLAZA_URL = new URL(
  "./art/winter-plaza-bare.png",
  import.meta.url,
).href;
const TAU = Math.PI * 2;
export function drawTreeOrnament(
  ctx,
  item,
  x,
  y,
  radius,
  clock = 0,
  highlighted = false,
) {
  const color = /^#[\da-f]{6}$/i.test(item.color || "")
    ? item.color
    : "#f1bd58";
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(clock * 1.8 + x) * 0.045);
  ctx.lineCap = "round";
  ctx.strokeStyle = "#edce8e";
  ctx.lineWidth = Math.max(0.8, radius * 0.13);
  ctx.beginPath();
  ctx.moveTo(0, -radius * 1.75);
  ctx.lineTo(0, -radius * 0.8);
  ctx.stroke();
  ctx.shadowColor = color;
  ctx.shadowBlur = highlighted ? radius * 2 : radius * 0.65;
  const fill = ctx.createLinearGradient(-radius, -radius, radius, radius);
  fill.addColorStop(0, "#fff5d7");
  fill.addColorStop(0.32, color);
  fill.addColorStop(1, color);
  ctx.fillStyle = fill;
  ctx.strokeStyle = "rgba(52,32,39,.5)";
  ctx.lineWidth = Math.max(0.8, radius * 0.11);
  ctx.beginPath();
  if (item.type === "star") {
    for (let i = 0; i < 10; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = radius * (i % 2 ? 0.52 : 1.25);
      const xx = Math.cos(angle) * r,
        yy = Math.sin(angle) * r;
      if (i) ctx.lineTo(xx, yy);
      else ctx.moveTo(xx, yy);
    }
    ctx.closePath();
  } else if (item.type === "heart") {
    ctx.moveTo(0, radius * 1.1);
    ctx.bezierCurveTo(
      -radius * 2,
      -radius * 0.3,
      -radius,
      -radius * 1.65,
      0,
      -radius * 0.58,
    );
    ctx.bezierCurveTo(
      radius,
      -radius * 1.65,
      radius * 2,
      -radius * 0.3,
      0,
      radius * 1.1,
    );
  } else if (item.type === "bell") {
    ctx.moveTo(-radius, radius * 0.65);
    ctx.quadraticCurveTo(
      -radius * 0.65,
      radius * 0.2,
      -radius * 0.65,
      -radius * 0.35,
    );
    ctx.quadraticCurveTo(0, -radius * 1.65, radius * 0.65, -radius * 0.35);
    ctx.quadraticCurveTo(radius * 0.65, radius * 0.2, radius, radius * 0.65);
    ctx.closePath();
  } else ctx.arc(0, 0, radius, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  if (item.type === "bell") {
    ctx.fillStyle = "#ffe2a4";
    ctx.beginPath();
    ctx.arc(0, radius * 0.8, radius * 0.3, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = "#fff8e4";
  ctx.beginPath();
  ctx.ellipse(
    -radius * 0.3,
    -radius * 0.4,
    radius * 0.15,
    radius * 0.22,
    -0.5,
    0,
    TAU,
  );
  ctx.fill();
  if (highlighted) {
    ctx.strokeStyle = "#fff0af";
    ctx.lineWidth = 1.7;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.9, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

// The editor shows the same artwork and world coordinates used in the plaza.
export function createTreeEditor(
  canvas,
  { decorations = [], selection, onPick = () => {} },
) {
  const ctx = canvas.getContext("2d");
  const image = new Image();
  image.decoding = "async";
  image.src = BARE_PLAZA_URL;
  let items = decorations,
    chosen = null,
    look = { ...selection },
    stopped = false,
    frame = 0;
  let start = null;
  const width = 540,
    height = 528;
  canvas.width = width;
  canvas.height = height;
  const project = (p) => ({
    x: ((p.x - TREE_CROP.x) / TREE_CROP.width) * width,
    y: ((p.y - TREE_CROP.y) / TREE_CROP.height) * height,
  });
  const world = (x, y) => ({
    x: TREE_CROP.x + (x / width) * TREE_CROP.width,
    y: TREE_CROP.y + (y / height) * TREE_CROP.height,
  });
  function paint(stamp = 0) {
    if (stopped) return;
    ctx.fillStyle = "#142c35";
    ctx.fillRect(0, 0, width, height);
    if (image.complete && image.naturalWidth)
      ctx.drawImage(
        image,
        TREE_CROP.x * image.naturalWidth,
        TREE_CROP.y * image.naturalHeight,
        TREE_CROP.width * image.naturalWidth,
        TREE_CROP.height * image.naturalHeight,
        0,
        0,
        width,
        height,
      );
    for (let i = 0; i < items.length; i++) {
      const p = project(treeOrnamentPoint(items[i], i));
      drawTreeOrnament(ctx, items[i], p.x, p.y, 15, stamp / 1000);
    }
    if (chosen) {
      const p = project(chosen);
      drawTreeOrnament(ctx, look, p.x, p.y, 17, stamp / 1000, true);
    }
    frame = requestAnimationFrame(paint);
  }
  function selectPoint(p) {
    const rounded = {
      x: Math.round(p.x * 10000) / 10000,
      y: Math.round(p.y * 10000) / 10000,
    };
    if (!isTreeBranch(rounded.x, rounded.y)) {
      onPick(null, "초록 가지를 눌러 주세요.");
      return;
    }
    chosen = rounded;
    onPick(chosen, "이 가지에 장식을 걸까요?");
  }
  const press = (e) => {
    if (!e.button) start = { x: e.clientX, y: e.clientY };
  };
  const cancel = () => {
    start = null;
  };
  const release = (e) => {
    if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12) {
      start = null;
      return;
    }
    start = null;
    const r = canvas.getBoundingClientRect();
    selectPoint(
      world(
        ((e.clientX - r.left) / r.width) * width,
        ((e.clientY - r.top) / r.height) * height,
      ),
    );
  };
  const key = (e) => {
    if (
      ![
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Enter",
        " ",
      ].includes(e.key)
    )
      return;
    e.preventDefault();
    let p = chosen ? { ...chosen } : { x: TREE_CENTER, y: 0.37 };
    if (e.key === "ArrowLeft") p.x -= 0.008;
    if (e.key === "ArrowRight") p.x += 0.008;
    if (e.key === "ArrowUp") p.y -= 0.015;
    if (e.key === "ArrowDown") p.y += 0.015;
    selectPoint(p);
  };
  canvas.addEventListener("pointerdown", press);
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("keydown", key);
  frame = requestAnimationFrame(paint);
  return {
    setDecorations(value) {
      items = Array.isArray(value) ? value : [];
    },
    setSelection(value) {
      look = { ...value };
    },
    clear() {
      chosen = null;
    },
    destroy() {
      stopped = true;
      cancelAnimationFrame(frame);
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("keydown", key);
    },
  };
}
