import {
  createOneButtonKit,
  paintNight,
  drawStar,
  drawSheep,
  drawGift,
  drawAvatarAt,
  clamp,
} from "./one-button-kit.js";

// Only an intentional, separate press can select an answer or catch a note.
// Reading and navigation still respond immediately.
function quietPress() {
  let previous = -Infinity;
  return () => {
    const now = performance.now();
    const ready = now - previous >= 550;
    previous = now;
    return ready;
  };
}

function verseStation(ctx) {
  const k = createOneButtonKit(ctx, {
    id: "verse",
    title: "말씀찾기 퀴즈",
    instruction: "쪽지가 금빛 원에 오면 눌러요.",
    buttonLabel: "말씀 쪽지 받기",
    total: 3,
  });
  const verses = [
    ctx.verses[0],
    ...ctx.shuffle(ctx.verses.slice(1), ctx.seed).slice(0, 2),
  ];
  const reading = ctx.element("section", "ob-reading");
  reading.hidden = true;
  const answer = ctx.element("div", "ob-answer");
  answer.hidden = true;
  answer.setAttribute("aria-live", "polite");
  ctx.field.append(reading, answer);
  const judgePress = quietPress();
  let round = 0,
    phase = "collect",
    clock = 0,
    errors = 0,
    totalErrors = 0,
    firstTries = 0,
    chosen = [],
    lastOption = -1,
    firstOption = 0,
    collectPoints = 0;
  const instruction = ctx.field.querySelector(".ob-instruction");
  const label = (text) => {
    instruction.textContent = text;
  };
  function showText() {
    const v = verses[round];
    reading.replaceChildren(
      ctx.element("strong", "", v.ref),
      ctx.element("p", "", v.text),
      ctx.element("p", "ob-question", v.question),
    );
    reading.hidden = false;
    k.canvas.hidden = true;
  }
  function collect() {
    const x = 320 + 210 * Math.sin(clock * 1.25 - 1.5);
    const quality = clamp(1 - Math.abs(x - 320) / 110, 0, 1);
    collectPoints = Math.round(350 + 650 * quality);
    k.award(
      collectPoints,
      quality > 0.7 ? "쪽지를 잘 받았어요!" : "말씀 쪽지를 찾았어요.",
      quality > 0.7 ? "perfect" : "good",
    );
    ctx.rememberVerse(verses[round]);
    chosen = ctx.shuffle(verses[round].answers, ctx.seed + round * 13);
    firstOption = 0;
    phase = "reading";
    k.setPaused(true);
    showText();
    k.setButton("읽었어요 · 문제 풀기");
    label("천천히 읽으세요. 읽는 동안 시계는 쉬어요.");
    k.setHint("아래 버튼을 누르면 답이 하나씩 나타나요.");
  }
  function startChoices() {
    phase = "quiz";
    clock = 0;
    lastOption = -1;
    k.setPaused(false);
    answer.hidden = false;
    label("맞는 답이 보일 때 아래 버튼을 눌러요.");
    k.setButton("이 답 고르기");
    k.setHint("답은 천천히 반복돼요. 놓쳐도 다시 돌아와요.");
    updateOption();
  }
  function updateOption() {
    const index = (firstOption + Math.floor(clock / 3.6)) % chosen.length;
    if (index === lastOption) return;
    lastOption = index;
    answer.replaceChildren(
      ctx.element("span", "", chosen[index]),
      ctx.element("small", "", "잠시 뒤 다음 답 · 반복해서 보여 드려요"),
    );
  }
  function nextRound() {
    round++;
    k.progress(round, 3);
    if (round === 3) {
      k.finish("예수님이 누구신지 말씀으로 만났어요", [
        ["모은 말씀", "3개"],
        ["첫 선택에 맞힌 말씀", firstTries + "개"],
        ["다시 생각한 횟수", totalErrors + "번"],
      ]);
      return;
    }
    phase = "collect";
    clock = 0;
    errors = 0;
    reading.hidden = true;
    answer.hidden = true;
    k.canvas.hidden = false;
    k.setPaused(false);
    k.setStage(round + 1 + " / 3 · 말씀 쪽지");
    label("쪽지가 금빛 원에 오면 눌러요.");
    k.setButton("말씀 쪽지 받기");
    k.setHint("다음 말씀을 만나러 가요. 가운데에서 받으면 보너스!");
  }
  k.setStage("1 / 3 · 말씀 쪽지");
  k.onStart = judgePress;
  k.onPress = () => {
    const ready = judgePress();
    if (!ready && (phase === "collect" || phase === "quiz")) return;
    if (phase === "collect") return collect();
    if (phase === "reading" || phase === "retry") return startChoices();
    if (phase === "solved") return nextRound();
    if (phase !== "quiz") return;
    if (chosen[lastOption] === verses[round].answers[0]) {
      const points = Math.max(900, 2600 - errors * 250);
      if (!errors) firstTries++;
      k.award(points, "맞았어요! " + verses[round].answers[0], "perfect");
      phase = "solved";
      k.setPaused(true);
      answer.hidden = true;
      k.setButton(round === 2 ? "말씀 여정 마치기" : "다음 말씀 만나기");
      label("맞았어요. 이 말씀을 마음에 담아요.");
    } else {
      errors++;
      totalErrors++;
      phase = "retry";
      k.setPaused(true);
      answer.hidden = true;
      // Resume from the next untried answer in this question's original order.
      chosen.splice(lastOption, 1);
      firstOption = lastOption % chosen.length;
      k.award(0, "괜찮아요. 위 말씀을 다시 읽고 생각해 보세요.", "miss");
      k.setButton("다시 생각했어요 · 답 고르기");
      label("정답의 단서는 위 말씀에 있어요.");
    }
  };
  function draw() {
    const g = k.g;
    if (!g) {
      if (k.started) {
        const near = Math.abs(Math.sin(clock * 1.25 - 1.5)) < 0.4;
        k.setHint(
          near ? "지금 쪽지가 금빛 원에 있어요." : "쪽지가 움직이고 있어요.",
        );
      }
      return;
    }
    paintNight(g, k.time, { stage: round });
    g.fillStyle = "#203b4da8";
    g.beginPath();
    g.ellipse(320, 227, 115, 60, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#ffe09b";
    g.lineWidth = 5;
    g.setLineDash([9, 7]);
    g.beginPath();
    g.arc(320, 195, 49, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    const x = 320 + 210 * Math.sin(clock * 1.25 - 1.5);
    g.save();
    g.translate(x, 195);
    g.rotate(Math.sin(clock) * 0.08);
    g.fillStyle = "#b58b57";
    g.fillRect(-35, -30, 70, 67);
    g.fillStyle = "#fff1ce";
    g.fillRect(-38, -35, 70, 66);
    g.strokeStyle = "#9d815e";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-25, -17);
    g.lineTo(17, -17);
    g.moveTo(-25, -3);
    g.lineTo(17, -3);
    g.moveTo(-25, 11);
    g.lineTo(0, 11);
    g.stroke();
    drawStar(g, 17, 16, 10, "#c78358");
    g.restore();
    drawAvatarAt(g, ctx.profile, 320, 340, 1.8, 0, "front");
    k.paintEffects();
  }
  const update = (dt) => {
    if (k.step(dt)) {
      clock += dt;
      if (phase === "quiz") updateOption();
    }
    if (!k.canvas.hidden) draw();
  };
  update.rankSeconds = () => k.time;
  update(0);
  return update;
}

const pictures = [
  { name: "양", color: "#d8eaca", type: "sheep" },
  { name: "별", color: "#ffe4a0", type: "star" },
  { name: "황금", color: "#f4d28b", type: "gold" },
  { name: "유향", color: "#a6dcca", type: "incense" },
  { name: "몰약", color: "#d0b7e5", type: "myrrh" },
  { name: "구유", color: "#efc7aa", type: "manger" },
];
function picture(g, index, x, y, s = 1) {
  const p = pictures[index];
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = "#1f304b";
  g.strokeStyle = p.color;
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(-67, -72, 134, 144, 18);
  g.fill();
  g.stroke();
  if (p.type === "sheep") drawSheep(g, 0, 20, 1.6);
  else if (p.type === "star") drawStar(g, 0, -10, 37);
  else if (p.type === "manger") {
    g.strokeStyle = "#d6ae80";
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(-33, -10);
    g.lineTo(25, 30);
    g.moveTo(33, -10);
    g.lineTo(-25, 30);
    g.stroke();
    g.fillStyle = "#edd3a1";
    g.beginPath();
    g.ellipse(0, -10, 38, 16, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#f6e9dc";
    g.beginPath();
    g.ellipse(0, -20, 24, 13, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#e9b499";
    g.beginPath();
    g.arc(-14, -23, 8, 0, Math.PI * 2);
    g.fill();
  } else drawGift(g, 0, 14, { gold: 0, incense: 1, myrrh: 2 }[p.type], 1.45);
  g.fillStyle = "#fff6df";
  g.font = "700 25px sans-serif";
  g.textAlign = "center";
  g.fillText(p.name, 0, 55);
  g.restore();
}
function pairStation(ctx) {
  const k = createOneButtonKit(ctx, {
    id: "pairs",
    title: "성탄 그림 짝맞추기",
    instruction: "오른쪽에 같은 그림이 보이면 눌러요.",
    buttonLabel: "같은 그림이에요",
    total: 12,
  });
  const judgePress = quietPress();
  let round = 0,
    clock = 0,
    phase = "preview",
    lock = 0,
    match = 0,
    perfect = 0,
    target = 0,
    order = [],
    lastShown = -1,
    rejectedSlot = -1,
    firstAnswer = true;
  const story = ctx.element("section", "ob-reading");
  story.hidden = true;
  ctx.field.append(story);
  const instruction = ctx.field.querySelector(".ob-instruction");
  const chapters = [
    [
      "목자들의 밤",
      "누가복음 2:16",
      "목자들은 구유에 누운 아기 예수님을 만났어요.",
    ],
    [
      "별을 따라온 사람들",
      "마태복음 2:11",
      "동방박사들은 황금·유향·몰약을 드렸어요.",
    ],
    [
      "기쁜 성탄 이야기",
      "누가복음 2:11",
      "천사는 구주 그리스도께서 태어나셨다고 전했어요.",
    ],
  ];
  function showPreview() {
    clock = 0;
    phase = "preview";
    story.hidden = true;
    k.canvas.hidden = false;
    k.setPaused(false);
    k.setButton("같은 그림이에요");
    k.setHint(
      "왼쪽 " +
        pictures[target].name +
        " 그림을 기억해요. 곧 오른쪽 그림이 바뀌어요.",
    );
    instruction.textContent = "왼쪽 그림과 같은 그림이 보이면 눌러요.";
  }
  function begin() {
    clock = 0;
    firstAnswer = true;
    target = (round * 5 + ctx.seed) % 6;
    order = ctx.shuffle([0, 1, 2, 3, 4, 5], ctx.seed + round * 17);
    lastShown = -1;
    rejectedSlot = -1;
    const chapter = Math.floor(round / 4),
      [title, ref, text] = chapters[chapter];
    k.setStage(chapter + 1 + " / 3 · " + title);
    if (round % 4 !== 0) return showPreview();
    phase = "reading";
    k.setPaused(true);
    k.canvas.hidden = true;
    story.replaceChildren(
      ctx.element("strong", "", ref),
      ctx.element("p", "", text),
    );
    story.hidden = false;
    instruction.textContent = "이야기를 읽고, 준비가 되면 그림을 열어요.";
    k.setButton("이야기 읽었어요 · 그림 보기");
    k.setHint("천천히 읽으세요. 읽는 동안 시계는 쉬어요.");
  }
  const period = () => [1.95, 1.8, 1.65][Math.floor(round / 4)];
  const currentSlot = () => Math.floor(Math.max(0, clock - 2.1) / period());
  const current = () => order[currentSlot() % order.length];
  k.onStart = () => {
    judgePress();
    begin();
  };
  k.onPress = () => {
    const ready = judgePress();
    if (phase === "reading") return showPreview();
    if (!ready || phase !== "scan" || currentSlot() === rejectedSlot) return;
    const c = current();
    if (c === target) {
      match++;
      if (firstAnswer) perfect++;
      const pts = firstAnswer ? 870 : 570;
      k.award(
        pts,
        firstAnswer ? "한 번에 찾았어요! +870" : "같은 그림을 찾았어요! +570",
        firstAnswer ? "perfect" : "good",
      );
      phase = "result";
      lock = 1.15;
      k.progress(round + 1, 12);
    } else {
      rejectedSlot = currentSlot();
      firstAnswer = false;
      k.award(0, "조금 달라요. 다음 그림도 살펴봐요.", "miss");
    }
  };
  function draw() {
    const g = k.g;
    if (!g || k.canvas.hidden || k.ended) return;
    paintNight(g, k.time, { stage: Math.floor(round / 4) });
    g.fillStyle = "#fff2d5";
    g.font = "700 25px sans-serif";
    g.textAlign = "center";
    g.fillText("찾을 그림", 165, 70);
    g.fillText("같은 그림일까요?", 475, 70);
    picture(g, target, 165, 182);
    const visible = phase === "scan" ? current() : target;
    picture(g, visible ?? 0, 475, 182);
    g.fillStyle = "#a7d9ce";
    g.font = "700 38px sans-serif";
    g.fillText("=", 320, 191);
    if (phase === "preview") {
      g.fillStyle = "#263b50e8";
      g.beginPath();
      g.roundRect(398, 102, 154, 158, 18);
      g.fill();
      drawStar(g, 475, 178, 22);
    }
    g.fillStyle = "#27495e";
    g.fillRect(410, 277, 130, 6);
    g.fillStyle = "#f5d38c";
    g.fillRect(
      410,
      277,
      phase === "result"
        ? 130
        : 130 * (1 - (Math.max(0, clock - 2.1) % period()) / period()),
      6,
    );
    drawAvatarAt(g, ctx.profile, 320, 352, 1.2, 0, "front");
    k.paintEffects();
  }
  k.setStage("1 / 3 · 목자들의 밤");
  const update = (dt) => {
    if (k.step(dt)) {
      clock += dt;
      if (phase === "preview" && clock >= 2.1) {
        phase = "scan";
        k.setHint("서두르지 않아도 돼요. 그림은 다시 돌아와요.");
      }
      if (phase === "result") {
        lock -= dt;
        if (lock <= 0) {
          round++;
          if (round === 12) {
            k.finish("성탄 그림책을 완성했어요", [
              ["찾은 짝", match + "쌍"],
              ["첫 선택에 성공", perfect + "쌍"],
            ]);
            return;
          }
          begin();
        }
      }
      if (phase === "scan") {
        const shown = current();
        if (shown !== lastShown) {
          lastShown = shown;
          const message =
            "찾을 그림: " +
            pictures[target].name +
            ". 지금 그림: " +
            pictures[shown].name +
            ".";
          k.canvas.setAttribute(
            "aria-label",
            message + " 같으면 버튼을 누르세요.",
          );
          k.setHint(message);
        }
      }
    }
    draw();
  };
  update.rankSeconds = () => k.time;
  update(0);
  return update;
}
export const oneButtonStoryStations = {
  verse: verseStation,
  pairs: pairStation,
};
