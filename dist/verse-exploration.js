import { createOneButtonKit } from './one-button-kit.js';
import {
  VERSE_WORLD,
  VERSE_ZONES,
  createVerseMap,
  clampVerseCamera,
  verseWorldPoint,
  hitVerseNote,
  moveFromVerseMinimap,
  drawVerseMap,
} from './verse-map.js';

export function verseExplorationStation(ctx) {
  const k = createOneButtonKit(ctx, {
    id: 'verse',
    title: '말씀찾기 퀴즈',
    instruction: '마을을 밀어 둘러보고, 물건 뒤에서 살짝 나온 쪽지를 눌러요.',
    buttonLabel: '단서 보기 · 발견 보너스 -150',
    total: 3,
  });
  k.canvas.height = VERSE_WORLD.viewH;
  k.canvas.style.aspectRatio = `${VERSE_WORLD.viewW} / ${VERSE_WORLD.viewH}`;
  k.canvas.style.touchAction = 'none';
  k.canvas.style.cursor = 'grab';
  k.canvas.tabIndex = 0;
  k.canvas.setAttribute('role', 'application');
  k.canvas.setAttribute(
    'aria-label',
    '별빛 마을 탐험 지도. 화면을 밀거나 방향키로 이동하고, 물건 뒤에서 보이는 쪽지를 누르세요. 아래 버튼은 단서를 보여 줍니다.',
  );
  ctx.footer.querySelector('.ob-control-note').textContent =
    '지도 밀기 · 쪽지 누르기 · 컴퓨터는 방향키 이동';
  const verses = [ctx.verses[0], ...ctx.shuffle(ctx.verses.slice(1), ctx.seed).slice(0, 2)];
  const map = createVerseMap(ctx.seed);
  const camera = { x: 80, y: 140 };
  const reading = ctx.element('section', 'ob-reading');
  const answer = ctx.element('div', 'ob-answer');
  reading.hidden = answer.hidden = true;
  answer.setAttribute('aria-live', 'polite');
  ctx.field.append(reading, answer);
  const instruction = ctx.field.querySelector('.ob-instruction');
  const label = (text) => {
    instruction.textContent = text;
  };
  let phase = 'search',
    active = null,
    done = 0,
    clock = 0,
    errors = 0,
    totalErrors = 0,
    falseFinds = 0,
    totalFalseFinds = 0,
    firstTries = 0,
    totalHints = 0,
    chosen = [],
    lastOption = -1,
    firstOption = 0,
    lastPress = -Infinity,
    lastMiss = -Infinity,
    drag = null,
    focusNote = null,
    focusUntil = 0,
    cameraTarget = null,
    disposed = false;
  const held = new Set();
  const isSearching = () =>
    !disposed && k.started && !k.ended && !document.hidden && phase === 'search';
  const safeRect = () =>
    k.canvas.getBoundingClientRect?.() || {
      left: 0,
      top: 0,
      width: 640,
      height: VERSE_WORLD.viewH,
    };
  const point = (event) => verseWorldPoint(event.clientX, event.clientY, safeRect(), camera);
  function showText() {
    const v = verses[active.id];
    reading.replaceChildren(
      ctx.element('strong', '', v.ref),
      ctx.element('p', '', v.text),
      ctx.element('p', 'ob-question', v.question),
    );
    reading.hidden = false;
    k.canvas.hidden = true;
  }
  function collect(note) {
    if (!note || note.found || !isSearching()) return;
    active = note;
    const points = Math.max(250, 1000 - note.hints * 150 - Math.min(300, falseFinds * 25));
    k.award(points, '숨은 말씀을 찾았어요!', points === 1000 ? 'perfect' : 'good');
    ctx.rememberVerse(verses[note.id]);
    chosen = ctx.shuffle(verses[note.id].answers, ctx.seed + note.id * 13);
    firstOption = 0;
    errors = 0;
    phase = 'reading';
    held.clear();
    drag = null;
    cameraTarget = null;
    k.setPaused(true);
    showText();
    k.setButton('읽었어요 · 문제 풀기');
    label('발견한 말씀을 천천히 읽어요. 읽는 동안 시계는 쉬어요.');
    k.setHint(VERSE_ZONES[note.zone].name + ' · ' + note.objectName + ' 뒤에서 찾은 말씀');
  }
  function miss() {
    if (k.time - lastMiss < 0.45) return;
    lastMiss = k.time;
    falseFinds++;
    totalFalseFinds++;
    k.feedback('여기는 쪽지가 없어요. 물건 가장자리의 작은 종이를 찾아보세요.', 'miss');
  }
  function tap(event) {
    const p = point(event);
    const local = { x: p.x - camera.x, y: p.y - camera.y };
    if (moveFromVerseMinimap(local, camera)) {
      cameraTarget = null;
      k.setHint('새 구역을 둘러보세요. 쪽지는 물건 뒤에 조금씩 보여요.');
      return;
    }
    const note = hitVerseNote(map, p, safeRect());
    if (note) collect(note);
    else miss();
  }
  function down(event) {
    if (!isSearching() || (event.button != null && event.button !== 0)) return;
    event.preventDefault();
    const p = point(event);
    drag = {
      id: event.pointerId,
      x: p.x,
      y: p.y,
      cameraX: camera.x,
      cameraY: camera.y,
      clientX: event.clientX,
      clientY: event.clientY,
      moved: false,
    };
    cameraTarget = null;
    k.canvas.setPointerCapture?.(event.pointerId);
    k.canvas.style.cursor = 'grabbing';
  }
  function move(event) {
    if (!drag || event.pointerId !== drag.id || !isSearching()) return;
    event.preventDefault();
    const r = safeRect();
    const dx = ((event.clientX - drag.clientX) * VERSE_WORLD.viewW) / r.width;
    const dy = ((event.clientY - drag.clientY) * VERSE_WORLD.viewH) / r.height;
    if (Math.hypot(dx, dy) > 9) drag.moved = true;
    if (drag.moved) {
      camera.x = drag.cameraX - dx;
      camera.y = drag.cameraY - dy;
      clampVerseCamera(camera);
    }
  }
  function up(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const wasDrag = drag.moved;
    drag = null;
    k.canvas.style.cursor = 'grab';
    k.canvas.releasePointerCapture?.(event.pointerId);
    if (!wasDrag && isSearching()) tap(event);
  }
  function cancel() {
    drag = null;
    held.clear();
    k.canvas.style.cursor = 'grab';
  }
  function keyboard(event) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code) || !isSearching())
      return;
    if (event.target?.closest?.('input,textarea,select,a')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    held.add(event.code);
    cameraTarget = null;
  }
  function keyUp(event) {
    held.delete(event.code);
  }
  k.canvas.addEventListener('pointerdown', down);
  k.canvas.addEventListener('pointermove', move);
  k.canvas.addEventListener('pointerup', up);
  k.canvas.addEventListener('pointercancel', cancel);
  window.addEventListener('keydown', keyboard, true);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', cancel);
  document.addEventListener('visibilitychange', cancel);
  ctx.onCleanup(() => {
    disposed = true;
    cancel();
    k.canvas.removeEventListener('pointerdown', down);
    k.canvas.removeEventListener('pointermove', move);
    k.canvas.removeEventListener('pointerup', up);
    k.canvas.removeEventListener('pointercancel', cancel);
    window.removeEventListener('keydown', keyboard, true);
    window.removeEventListener('keyup', keyUp);
    window.removeEventListener('blur', cancel);
    document.removeEventListener('visibilitychange', cancel);
  });

  function hint() {
    const note = map.notes.find((item) => !item.found);
    if (!note) return;
    if (note.hints < 3) {
      note.hints++;
      totalHints++;
    }
    const zone = VERSE_ZONES[note.zone];
    if (note.hints === 1) {
      k.setHint(
        `${zone.name}에 있는 ${note.objectName} 뒤를 살펴보세요. 발견 보너스가 150점 줄었어요.`,
      );
    } else if (note.hints === 2) {
      cameraTarget = clampVerseCamera({
        x: zone.x + zone.width / 2 - VERSE_WORLD.viewW / 2,
        y: zone.y + zone.height / 2 - VERSE_WORLD.viewH / 2,
      });
      k.setHint(`${zone.name}으로 안내할게요. ${note.objectName} 가장자리에서 작은 종이를 찾아요.`);
    } else {
      cameraTarget = clampVerseCamera({
        x: note.hitX - VERSE_WORLD.viewW / 2,
        y: note.hitY - VERSE_WORLD.viewH / 2,
      });
      focusNote = note;
      focusUntil = k.time + 5;
      k.setHint(
        `반짝이는 원 안의 ${note.objectName} 뒤를 눌러보세요. 더 이상 힌트 점수가 줄지 않아요.`,
      );
    }
  }
  function updateOption() {
    const index = (firstOption + Math.floor(clock / 3.6)) % chosen.length;
    if (index === lastOption) return;
    lastOption = index;
    answer.replaceChildren(
      ctx.element('span', '', chosen[index]),
      ctx.element('small', '', '잠시 뒤 다음 답 · 반복해서 보여 드려요'),
    );
  }
  function startChoices() {
    phase = 'quiz';
    clock = 0;
    lastOption = -1;
    k.setPaused(false);
    answer.hidden = false;
    label('맞는 답이 보일 때 아래 버튼을 눌러요.');
    k.setButton('이 답 고르기');
    k.setHint('답은 천천히 반복돼요. 놓쳐도 다시 돌아와요.');
    updateOption();
  }
  function continueMap() {
    active.found = true;
    done++;
    k.progress(done, 3);
    if (done === 3) {
      k.finish('숨어 있던 말씀 세 장을 모두 찾았어요', [
        ['발견한 말씀', '3장'],
        ['첫 선택에 맞힌 말씀', firstTries + '개'],
        ['사용한 단서', totalHints + '번'],
        ['다시 살핀 곳', totalFalseFinds + '곳'],
      ]);
      return;
    }
    phase = 'search';
    falseFinds = 0;
    reading.hidden = answer.hidden = true;
    k.canvas.hidden = false;
    k.setPaused(false);
    k.setStage('말씀 탐험 · ' + done + ' / 3장');
    k.setButton('단서 보기 · 발견 보너스 -150');
    label('아직 찾지 못한 구역의 물건 뒤를 살펴보세요.');
    k.setHint('미니맵을 누르면 멀리 이동할 수 있어요. 숲길 · 우물 장터 · 목자의 들판');
  }
  k.setStage('넓은 마을 탐험 · 0 / 3장');
  k.onStart = () => {
    lastPress = performance.now();
    k.setHint('숲길·장터·들판에 한 장씩 숨어 있어요. 화면을 밀어 구석구석 살펴보세요.');
  };
  k.onPress = () => {
    const now = performance.now(),
      ready = now - lastPress >= 550;
    lastPress = now;
    if (!ready && (phase === 'search' || phase === 'quiz')) return;
    if (phase === 'search') return hint();
    if (phase === 'reading' || phase === 'retry') return startChoices();
    if (phase === 'solved') return continueMap();
    if (phase !== 'quiz') return;
    if (chosen[lastOption] === verses[active.id].answers[0]) {
      if (!errors) firstTries++;
      k.award(
        Math.max(900, 2600 - errors * 250),
        '맞았어요! ' + verses[active.id].answers[0],
        'perfect',
      );
      phase = 'solved';
      k.setPaused(true);
      answer.hidden = true;
      k.setButton(done === 2 ? '말씀 여정 마치기' : '다른 쪽지 찾으러 가기');
      label('맞았어요. 이 말씀을 수첩에 담았어요.');
    } else {
      errors++;
      totalErrors++;
      phase = 'retry';
      k.setPaused(true);
      answer.hidden = true;
      chosen.splice(lastOption, 1);
      firstOption = lastOption % chosen.length;
      k.award(0, '괜찮아요. 위 말씀을 다시 읽고 생각해 보세요.', 'miss');
      k.setButton('다시 생각했어요 · 답 고르기');
      label('정답의 단서는 위 말씀에 있어요.');
    }
  };
  const update = (dt) => {
    if (k.step(dt)) {
      const d = Math.min(dt, 0.25);
      if (phase === 'quiz') {
        clock += d;
        updateOption();
      }
      if (phase === 'search') {
        camera.x += ((held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0)) * d * 390;
        camera.y += ((held.has('ArrowDown') ? 1 : 0) - (held.has('ArrowUp') ? 1 : 0)) * d * 390;
        if (cameraTarget) {
          const amount = 1 - Math.exp(-d * 5);
          camera.x += (cameraTarget.x - camera.x) * amount;
          camera.y += (cameraTarget.y - camera.y) * amount;
          if (Math.hypot(cameraTarget.x - camera.x, cameraTarget.y - camera.y) < 1)
            cameraTarget = null;
        }
        clampVerseCamera(camera);
      }
    }
    if (!k.canvas.hidden && k.g) {
      drawVerseMap(k.g, map, camera, k.time, {
        found: done,
        started: k.started,
        focusNote: k.time < focusUntil ? focusNote : null,
      });
      k.paintEffects();
    }
  };
  update.rankSeconds = () => k.time;
  update(0);
  return update;
}
