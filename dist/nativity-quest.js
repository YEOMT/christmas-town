import { drawAvatar } from './avatar.js';
import { createCarolAudio } from './carol-audio.js';
import { drawVerseMap, VERSE_WORLD, VERSE_MINIMAP, verseWorldPoint } from './verse-map.js';
import {
  NATIVITY_COPYRIGHT,
  NATIVITY_VERSES,
  NATIVITY_PIECES,
  freshNativityProgress,
  normalizeNativityProgress,
  mergeNativityProgress,
  applyNativityAction,
  nativityPhase,
  createNativityWorld,
  moveNativityAvatar,
  followNativityCamera,
  nativityPath,
  canCollectNativityPiece,
} from './nativity-model.js';

export const NATIVITY_ART = new URL('./art/nativity-puzzle.webp', import.meta.url).href;
// One team may use one device, or the caller can supply the same progress transport to several.
export function nativityQuestStation(ctx) {
  const el = (tag, cls, text) => ctx.element(tag, cls, text);
  const button = (text, fn, cls = '') => {
    const b = el('button', 'nq-button ' + cls, text);
    b.type = 'button';
    b.onclick = fn;
    return b;
  };
  if (typeof document !== 'undefined' && !document.querySelector?.('link[data-nativity-style]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = new URL('./nativity-quest.css', import.meta.url).href;
    style.dataset.nativityStyle = 'true';
    document.head?.append(style);
  }
  const root = el('section', 'nq-game'),
    heading = el('header', 'nq-heading');
  const title = el('div', ''),
    titleSmall = el('span', 'nq-eyebrow', '함께 완성하는 성탄 이야기');
  title.append(titleSmall, el('h2', '', '우리의 구원자, 우리의 왕 예수님'));
  const badge = el('span', 'nq-team', ctx.coop?.teamName || '우리의 말씀 여정');
  heading.append(title, badge);
  const steps = el('ol', 'nq-steps');
  const content = el('div', 'nq-content'),
    feedback = el('p', 'nq-feedback');
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');
  root.append(heading, steps, content, feedback);
  ctx.field.replaceChildren(root);
  ctx.field.classList.add('nq-field');
  const controls = el('div', 'nq-controls');
  ctx.footer.replaceChildren(controls);
  ctx.footer.classList.add('nq-footer');
  const world = createNativityWorld(),
    keys = new Set(),
    listeners = [];
  const storageKey =
    ctx.coop?.storageKey ||
    ctx.storageKey ||
    `christmas-town:nativity:v1:${ctx.profile?.id || 'solo'}`;
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
  } catch {}
  let progress = normalizeNativityProgress(ctx.coop ? ctx.coop.state : saved);
  let avatar = { x: 365, y: 655, direction: 'front', step: 0, walking: false };
  let camera = { x: 45, y: 404 },
    elapsed = 0,
    moveSent = -1,
    peers = [],
    route = [],
    joystick = { x: 0, y: 0 };
  let tab = 'explore',
    started = false,
    disposed = false,
    busy = false,
    selected = null,
    opened = null;
  let canvas,
    g,
    interact,
    joystickKnob,
    closestId = -1,
    hinted = null,
    hintCursor = 0,
    finished = false,
    readingLeader = null;
  let bellAudio,
    unreadTransport = false,
    lastMove = '';
  const music = createCarolAudio({ preference: ctx.musicEnabled !== false });
  music.area('church');
  music.select('베이스');
  music.pause(true);
  const listen = (target, type, fn, options) => {
    target?.addEventListener(type, fn, options);
    listeners.push(() => target?.removeEventListener(type, fn, options));
  };
  const message = (text) => {
    feedback.textContent = text;
  };
  const count = (field) => Object.keys(progress[field]).length;
  const canLead = () =>
    typeof ctx.coop?.isLeader === 'function' ? ctx.coop.isLeader() : ctx.coop?.isLeader !== false;
  const verseText = (id) => {
    const v = NATIVITY_VERSES[id],
      texts = typeof ctx.licensedTexts === 'function' ? ctx.licensedTexts() : ctx.licensedTexts;
    const supplied = texts?.[id] ?? texts?.[v.id] ?? texts?.[v.ref];
    return typeof supplied === 'string' ? supplied : supplied?.text || '';
  };
  function remember(id) {
    const v = NATIVITY_VERSES[id];
    ctx.rememberVerse?.({ ...v, text: verseText(id), translation: '개역개정', source: v.source });
  }
  function save() {
    if (!ctx.coop)
      try {
        localStorage.setItem(storageKey, JSON.stringify(progress));
      } catch {}
  }
  function updateSteps() {
    const stage = nativityPhase(progress);
    steps.replaceChildren(
      ...[
        ['탐험', count('collected') + ' / 5'],
        ['그림 맞추기', count('placed') + ' / 5'],
        ['함께 낭독', progress.readCount + ' / 5'],
      ].map(([name, value], i) => {
        const li = el('li', '');
        li.append(el('span', '', String(i + 1)), el('strong', '', name), el('small', '', value));
        li.classList.toggle('is-current', stage === ['explore', 'assembly', 'reading'][i]);
        li.classList.toggle(
          'is-done',
          [count('collected') === 5, count('placed') === 5, progress.complete][i],
        );
        return li;
      }),
    );
  }
  function accept(next) {
    if (disposed || !next) return;
    const previous = progress;
    progress = mergeNativityProgress(previous, next);
    const newPieces = NATIVITY_PIECES.filter(
      (p) => progress.collected[p.id] && !previous.collected[p.id],
    );
    const changed =
      newPieces.length > 0 ||
      progress.readCount !== previous.readCount ||
      NATIVITY_PIECES.some((p) => progress.placed[p.id] !== previous.placed[p.id]);
    // Room presence and avatar positions also deliver snapshots. Replacing the map
    // would clear held keys and disconnect the finger from its captured joystick.
    if (!changed) {
      if (readingLeader !== null && readingLeader !== canLead()) render();
      return;
    }
    save();
    for (const p of newPieces) remember(p.id);
    const phase = nativityPhase(progress);
    if (phase !== nativityPhase(previous) && ['reading', 'complete'].includes(phase)) opened = null;
    if (canvas && phase === 'explore') {
      updateSteps();
      return;
    }
    render();
  }
  async function action(a) {
    if (busy || disposed) return false;
    let next;
    try {
      next = applyNativityAction(progress, a, {
        canLead: canLead(),
        ...(a.type === 'collect' ? { position: avatar } : {}),
      });
    } catch (error) {
      message(error.message);
      return false;
    }
    busy = true;
    try {
      if (ctx.coop?.send) {
        const result = await ctx.coop.send({
          ...a,
          ...(a.type === 'collect' ? { position: { x: avatar.x, y: avatar.y } } : {}),
        });
        if (result?.ok === false) throw Error(result.error || '연결을 확인한 뒤 다시 눌러 주세요.');
        if (disposed) return false;
        accept(result?.state || next);
      } else accept(next);
      return true;
    } catch (error) {
      message(error.message || '잠시 뒤 다시 시도해 주세요.');
      return false;
    } finally {
      busy = false;
    }
  }
  function textBlock(id, cls = '') {
    const v = NATIVITY_VERSES[id],
      text = verseText(id),
      block = el('section', 'nq-verse ' + cls);
    block.append(
      el('span', 'nq-eyebrow', id < 3 ? '구약의 약속' : '신약의 성취'),
      el('h3', '', v.ref),
    );
    if (text) block.append(el('p', 'nq-scripture', text));
    else {
      block.append(
        el('p', 'nq-scripture nq-source-note', '개역개정 말씀을 열어 함께 읽어 주세요.'),
      );
      const link = el('a', 'nq-button', '대한성서공회에서 개역개정 본문 읽기');
      link.href = v.source;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      block.append(link);
    }
    const attribution = el('a', 'nq-attribution', NATIVITY_COPYRIGHT);
    attribution.href = v.source;
    attribution.target = '_blank';
    attribution.rel = 'noopener noreferrer';
    block.append(attribution);
    return block;
  }
  function piecePicture(id, cls = '') {
    const pic = el('span', 'nq-fragment ' + cls);
    pic.style.backgroundImage = `url("${NATIVITY_ART}")`;
    pic.style.backgroundPosition = `${id * 25}% center`;
    pic.setAttribute('aria-hidden', 'true');
    return pic;
  }
  function showDiscovery(id) {
    opened = id;
    route = [];
    joystick = { x: 0, y: 0 };
    keys.clear();
    render();
  }
  async function collect() {
    if (closestId < 0 || opened !== null) return;
    const id = closestId;
    if (await action({ type: 'collect', pieceId: id })) {
      showDiscovery(id);
    }
  }
  function showHint() {
    const remaining = NATIVITY_PIECES.filter((p) => !progress.collected[p.id]);
    if (!remaining.length) {
      tab = 'assembly';
      render();
      return;
    }
    hinted = remaining[hintCursor++ % remaining.length];
    message(`길잡이: ${hinted.clue}에서 반짝이는 그림 조각을 찾아보세요. 지도에 별로 표시했어요.`);
  }
  function destination(p) {
    route = nativityPath(world, avatar, p);
    if (!route.length) message('이곳은 지나갈 수 없어요. 눈길 쪽을 눌러 주세요.');
  }
  function setupMap() {
    const top = el('div', 'nq-map-top');
    top.append(
      el('p', '', '가고 싶은 곳을 누르거나 방향키로 걸어요. 조각 가까이에서 살펴보세요.'),
      button(
        '모은 그림 보기',
        () => {
          tab = 'assembly';
          render();
        },
        'nq-secondary',
      ),
    );
    canvas = el('canvas', 'nq-canvas');
    canvas.width = 640;
    canvas.height = 440;
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'application');
    canvas.setAttribute(
      'aria-label',
      '성탄 마을. 방향키 또는 WASD로 걷고, E나 스페이스로 가까운 퍼즐 조각을 발견합니다. 터치는 가고 싶은 곳을 누르세요.',
    );
    g = canvas.getContext('2d');
    content.append(top, canvas);
    canvas.onpointerdown = (event) => {
      if (event.button != null && event.button !== 0) return;
      event.preventDefault();
      music.unlock();
      const rect = canvas.getBoundingClientRect(),
        p = verseWorldPoint(event.clientX, event.clientY, rect, camera);
      const m = VERSE_MINIMAP,
        x = p.x - camera.x,
        y = p.y - camera.y;
      if (x >= m.x && y >= m.y && x <= m.x + m.width && y <= m.y + m.height)
        destination({ x: ((x - m.x) / m.width) * 2400, y: ((y - m.y) / m.height) * 1320 });
      else destination(p);
    };
    const stick = el('div', 'nq-stick');
    stick.setAttribute('role', 'group');
    stick.setAttribute('aria-label', '이동 조이스틱');
    joystickKnob = el('span', 'nq-stick-knob', '✥');
    stick.append(joystickKnob);
    let activePointer = null;
    const steer = (e) => {
      const r = stick.getBoundingClientRect(),
        x = (e.clientX - r.left - r.width / 2) / (r.width * 0.36),
        y = (e.clientY - r.top - r.height / 2) / (r.height * 0.36),
        len = Math.max(1, Math.hypot(x, y));
      joystick = { x: x / len, y: y / len };
      route = [];
      joystickKnob.style.transform = `translate(${joystick.x * 24}px,${joystick.y * 24}px)`;
    };
    stick.onpointerdown = (e) => {
      e.preventDefault();
      activePointer = e.pointerId;
      stick.setPointerCapture?.(e.pointerId);
      steer(e);
      music.unlock();
    };
    stick.onpointermove = (e) => {
      if (e.pointerId === activePointer) steer(e);
    };
    stick.onpointerup = stick.onpointercancel = (e) => {
      if (e.pointerId !== activePointer) return;
      activePointer = null;
      joystick = { x: 0, y: 0 };
      joystickKnob.style.transform = '';
    };
    interact = button('조각 가까이 걸어가요', collect, 'nq-primary');
    interact.disabled = true;
    const controlsRight = el('div', 'nq-control-actions');
    controlsRight.append(interact, button('길잡이 · 언제든 사용', showHint, 'nq-secondary'));
    controls.append(stick, controlsRight);
    draw();
  }
  async function place(id, slot) {
    if (id === null) return message('아래 그림 조각을 먼저 선택해 주세요.');
    if (id !== slot) {
      message('괜찮아요. 그림과 말씀의 흐름을 보고 다른 자리에 놓아 보세요.');
      return;
    }
    if (await action({ type: 'place', pieceId: id, slot })) {
      selected = null;
      message(
        count('placed') === 5
          ? '그림이 완성됐어요! 이제 약속에서 성취까지 다섯 말씀을 함께 읽어요.'
          : '딱 맞았어요. 다음 조각도 함께 찾아보세요.',
      );
    }
  }
  function puzzle() {
    content.append(
      el(
        'p',
        'nq-intro-copy',
        '그림 조각을 끌어 놓거나, 조각을 누른 뒤 빈자리를 눌러요. 틀려도 괜찮아요.',
      ),
    );
    const board = el('div', 'nq-board');
    board.setAttribute(
      'aria-label',
      '성탄 그림 퍼즐. 왼쪽부터 구약의 예언 세 조각, 신약의 성취 두 조각',
    );
    for (let id = 0; id < 5; id++) {
      const slot = button('', () => place(selected, id), 'nq-slot');
      slot.dataset.slot = String(id);
      slot.setAttribute(
        'aria-label',
        `${id + 1}번째 자리, ${NATIVITY_VERSES[id].ref}${progress.placed[id] ? ', 맞춤' : ''}`,
      );
      slot.classList.toggle('is-placed', !!progress.placed[id]);
      if (progress.placed[id]) slot.append(piecePicture(id));
      else
        slot.append(
          el('span', 'nq-slot-number', String(id + 1)),
          el('small', '', id < 3 ? '약속' : '성취'),
        );
      slot.ondragover = (e) => {
        e.preventDefault();
        slot.classList.add('is-near');
      };
      slot.ondragleave = () => slot.classList.remove('is-near');
      slot.ondrop = (e) => {
        e.preventDefault();
        slot.classList.remove('is-near');
        const raw = e.dataTransfer?.getData('text/plain');
        place(raw === '' ? selected : Number(raw), id);
      };
      board.append(slot);
    }
    content.append(board);
    const tray = el('div', 'nq-tray');
    tray.setAttribute('aria-label', '우리가 모은 그림 조각');
    // A stable shuffled tray makes ordering a shared choice, never a race.
    for (const id of [3, 1, 4, 0, 2]) {
      if (progress.placed[id]) continue;
      const found = progress.collected[id],
        card = button(
          '',
          () => {
            if (!found) return;
            selected = id;
            render();
            message(`${NATIVITY_VERSES[id].ref} 조각을 골랐어요. 그림의 빈자리를 눌러 주세요.`);
          },
          'nq-piece',
        );
      card.disabled = !found;
      card.draggable = !!found;
      card.classList.toggle('is-selected', selected === id);
      card.setAttribute('aria-pressed', String(selected === id));
      card.append(
        found ? piecePicture(id) : el('span', 'nq-unknown', '?'),
        el('strong', '', found ? NATIVITY_VERSES[id].ref : '아직 찾지 못했어요'),
      );
      card.ondragstart = (e) => {
        selected = id;
        e.dataTransfer?.setData('text/plain', String(id));
      };
      card.onpointerdown = (e) => {
        if (!found) return;
        card._drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
        card.setPointerCapture?.(e.pointerId);
      };
      card.onpointermove = (e) => {
        if (!card._drag || card._drag.id !== e.pointerId) return;
        if (Math.hypot(e.clientX - card._drag.x, e.clientY - card._drag.y) > 8) {
          card._drag.moved = true;
          card.style.transform = `translate(${e.clientX - card._drag.x}px,${e.clientY - card._drag.y}px)`;
          card.classList.add('is-dragging');
        }
      };
      card.onpointerup = (e) => {
        const drag = card._drag;
        card._drag = null;
        card.style.transform = '';
        card.classList.remove('is-dragging');
        if (!drag?.moved) return;
        e.preventDefault();
        const r = board.getBoundingClientRect(),
          snap = 24;
        if (
          e.clientX >= r.left - snap &&
          e.clientX <= r.right + snap &&
          e.clientY >= r.top - snap &&
          e.clientY <= r.bottom + snap
        )
          place(id, Math.min(4, Math.max(0, Math.floor((e.clientX - r.left) / (r.width / 5)))));
      };
      card.onpointercancel = () => {
        card._drag = null;
        card.style.transform = '';
        card.classList.remove('is-dragging');
      };
      tray.append(card);
    }
    content.append(tray);
    controls.append(
      button(
        '마을로 돌아가기',
        () => {
          tab = 'explore';
          render();
        },
        'nq-secondary',
      ),
      button(
        '말씀 순서 힌트',
        () => message('이사야 9:6 → 예레미야 23:5 → 미가 5:2 → 마태복음 1:21 → 누가복음 2:11'),
        'nq-secondary',
      ),
    );
  }
  function ringBell() {
    if (ctx.musicEnabled === false) return;
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    try {
      bellAudio ||= new Audio();
      bellAudio.resume?.();
      for (let bell = 0; bell < 3; bell++)
        for (const [ratio, level] of [
          [1, 0.06],
          [2.76, 0.014],
          [5.4, 0.004],
        ]) {
          const osc = bellAudio.createOscillator(),
            gain = bellAudio.createGain(),
            at = bellAudio.currentTime + bell * 0.85;
          osc.frequency.value = [523.25, 659.25, 783.99][bell] * ratio;
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.exponentialRampToValueAtTime(level, at + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + 3.2);
          osc.connect(gain);
          gain.connect(bellAudio.destination);
          osc.start(at);
          osc.stop(at + 3.3);
          osc.onended = () => {
            osc.disconnect();
            gain.disconnect();
          };
        }
    } catch {}
  }
  function render() {
    if (disposed) return;
    readingLeader = null;
    updateSteps();
    content.replaceChildren();
    controls.replaceChildren();
    canvas = null;
    g = null;
    interact = null;
    joystick = { x: 0, y: 0 };
    keys.clear();
    const phase = nativityPhase(progress);
    if (!started) {
      const cover = el('div', 'nq-cover');
      cover.style.backgroundImage = `url("${NATIVITY_ART}")`;
      const copy = el('div', 'nq-cover-copy');
      copy.append(
        el('span', 'nq-eyebrow', '약속에서 성취까지'),
        el('h3', '', '다섯 말씀,\n하나의 성탄 그림'),
        el('p', '', '마을을 걸으며 그림 조각을 모으고, 예수님을 가리키는 다섯 말씀을 함께 읽어요.'),
      );
      cover.append(copy);
      content.append(cover);
      controls.append(
        button(
          phase === 'explore' && !count('collected') ? '함께 탐험 시작' : '우리의 여정 이어가기',
          () => {
            started = true;
            music.unlock();
            render();
          },
          'nq-primary',
        ),
      );
      return;
    }
    if (phase === 'complete') {
      const ending = el('div', 'nq-ending'),
        art = el('img', 'nq-full-art');
      art.src = NATIVITY_ART;
      art.alt = '별빛 아래 구유의 아기 예수님을 바라보는 마리아, 요셉과 목자들';
      ending.append(art, el('span', 'nq-ending-light'), el('div', 'nq-ending-stars', '✦  ✧  ✦'));
      const copy = el('div', 'nq-ending-copy');
      copy.append(
        el('p', 'nq-eyebrow', 'JOY TO THE WORLD'),
        el('h3', '', '우리의 구원자,\n우리의 왕 예수님이 오셨습니다.'),
        el('p', '', '예수님의 탄생을 기뻐합니다.'),
      );
      ending.append(copy);
      content.append(ending);
      controls.append(
        button(
          music.enabled() ? '성탄 음악 끄기' : '성탄 음악 듣기',
          () => {
            music.preference(!music.enabled());
            music.unlock();
            render();
          },
          'nq-secondary',
        ),
      );
      if (!finished) {
        finished = true;
        ringBell();
        music.pause(false);
        music.unlock();
        ctx.finishCoop?.({ completed: true, collected: 5, readCount: 5 });
      }
      return;
    }
    if (opened !== null) {
      const discovery = el('div', 'nq-discovery');
      discovery.append(piecePicture(opened), textBlock(opened));
      content.append(discovery);
      message('이 그림 조각을 우리 팀의 퍼즐과 말씀 수첩에 담았어요.');
      controls.append(
        button(
          count('collected') === 5 ? '다섯 조각 맞추러 가기' : '다른 조각 찾으러 가기',
          () => {
            opened = null;
            if (count('collected') === 5) tab = 'assembly';
            render();
          },
          'nq-primary',
        ),
      );
      return;
    }
    if (phase === 'reading') {
      readingLeader = canLead();
      const art = el('img', 'nq-reading-art');
      art.src = NATIVITY_ART;
      art.alt = '다섯 조각이 이어진 완성된 성탄 그림';
      content.append(
        art,
        el('p', 'nq-reading-title', `함께 소리 내어 읽어요 · ${progress.readCount + 1} / 5`),
        textBlock(progress.readCount, 'nq-read-aloud'),
      );
      const read = button(
        progress.readCount === 4
          ? '다 함께 읽었어요 · 성탄의 기쁨으로'
          : '다 함께 읽었어요 · 다음 말씀',
        () => {
          music.unlock();
          action({ type: 'read', index: progress.readCount });
        },
        'nq-primary',
      );
      read.disabled = !readingLeader;
      controls.append(read);
      if (!readingLeader)
        controls.append(el('p', '', '다 함께 낭독한 뒤 팀 대표가 다음 말씀을 열어요.'));
      message('속도를 맞출 필요 없어요. 서로의 목소리를 들으며 천천히 읽어요.');
      return;
    }
    if (tab === 'assembly' || phase === 'assembly') puzzle();
    else setupMap();
  }
  function draw() {
    if (!g || !canvas) return;
    const actors = [
      ...NATIVITY_PIECES.filter((p) => !progress.collected[p.id]).map((p) => ({
        ...p,
        kind: 'piece',
      })),
      ...peers.filter((p) => p.id !== ctx.profile?.id).map((p) => ({ ...p, kind: 'peer' })),
      { ...avatar, kind: 'me', profile: ctx.profile },
    ];
    drawVerseMap(g, world, camera, elapsed, {
      quest: true,
      started: true,
      found: count('collected'),
      actors,
      drawActor: (paint, p) => {
        if (p.kind === 'piece') {
          paint.save();
          paint.translate(p.x, p.y - 10 + Math.sin(elapsed * 2 + p.id) * 2);
          const near = canCollectNativityPiece(avatar, p.id);
          paint.shadowColor = '#ffdf8e';
          paint.shadowBlur = near || hinted?.id === p.id ? 18 : 6;
          paint.fillStyle = '#efd79e';
          paint.strokeStyle = '#b18b4f';
          paint.lineWidth = 2;
          paint.beginPath();
          paint.roundRect(-12, -13, 24, 26, 5);
          paint.fill();
          paint.stroke();
          paint.fillStyle = '#486a7a';
          paint.beginPath();
          paint.arc(0, 0, 5, 0, Math.PI * 2);
          paint.fill();
          paint.fillStyle = '#fff7d1';
          paint.font = '18px serif';
          paint.textAlign = 'center';
          paint.fillText('✦', 0, -22);
          paint.restore();
        } else {
          drawAvatar(paint, p.profile || p, p.x, p.y, 0.69, {
            direction: p.direction || 'front',
            step: p.walking ? p.step || elapsed * 8 : 0,
            time: elapsed,
          });
          paint.fillStyle = p.kind === 'me' ? '#fff4cb' : '#d4f0ec';
          paint.font = '600 14px Pretendard,sans-serif';
          paint.textAlign = 'center';
          paint.fillText(
            p.kind === 'me' ? ctx.profile?.name || '나' : p.name || '팀 친구',
            p.x,
            p.y + 19,
          );
        }
      },
    });
    const m = VERSE_MINIMAP;
    g.fillStyle = '#fff3ad';
    g.beginPath();
    g.arc(m.x + (avatar.x / 2400) * m.width, m.y + (avatar.y / 1320) * m.height, 4, 0, Math.PI * 2);
    g.fill();
    if (hinted && !progress.collected[hinted.id]) {
      g.font = '17px serif';
      g.textAlign = 'center';
      g.fillStyle = '#fff9c5';
      g.fillText('★', m.x + (hinted.x / 2400) * m.width, m.y + (hinted.y / 1320) * m.height + 5);
    }
    if (route.length) {
      const p = route.at(-1);
      g.strokeStyle = '#ffedb6';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(p.x - camera.x, p.y - camera.y, 15, 7, 0, 0, Math.PI * 2);
      g.stroke();
    }
  }
  function stopInput() {
    keys.clear();
    route = [];
    joystick = { x: 0, y: 0 };
    avatar.walking = false;
    music.pause(document.hidden || nativityPhase(progress) !== 'complete');
  }
  const movementKeys = [
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
  ];
  listen(
    window,
    'keydown',
    (e) => {
      if (
        disposed ||
        !started ||
        !canvas ||
        document.hidden ||
        e.target?.closest?.('input,textarea,select,a')
      )
        return;
      if (movementKeys.includes(e.code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        keys.add(e.code);
        route = [];
      }
      if (['KeyE', 'Space'].includes(e.code) && !e.repeat && !e.target?.closest?.('button')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        collect();
      }
    },
    true,
  );
  listen(window, 'keyup', (e) => keys.delete(e.code));
  listen(window, 'blur', stopInput);
  listen(document, 'visibilitychange', stopInput);
  const unsubscribe = ctx.coop?.subscribe?.((value) => {
    if (disposed) return;
    const next = value?.state || value;
    if (value?.players) peers = value.players;
    accept(next);
  });
  const update = (dt) => {
    if (disposed || !started || document.hidden) return;
    elapsed += Math.min(0.25, Math.max(0, dt));
    if (canvas && opened === null) {
      let input = {
        x:
          (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) -
          (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0) +
          joystick.x,
        y:
          (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0) -
          (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) +
          joystick.y,
      };
      if (!Math.hypot(input.x, input.y) && route.length) {
        while (route.length && Math.hypot(route[0].x - avatar.x, route[0].y - avatar.y) < 8)
          route.shift();
        if (route.length) {
          const dx = route[0].x - avatar.x,
            dy = route[0].y - avatar.y,
            distance = Math.hypot(dx, dy);
          const amount = Math.min(1, distance / Math.max(1, 220 * Math.min(dt, 0.25)));
          input = { x: (dx / distance) * amount, y: (dy / distance) * amount };
        }
      }
      const previous = avatar;
      avatar = moveNativityAvatar(avatar, input, dt, world);
      if (dt > 0 && route.length && !avatar.walking && Math.hypot(input.x, input.y) > 0) {
        route = [];
        message('길을 따라 가까운 곳을 다시 눌러 주세요.');
      }
      camera = followNativityCamera(camera, avatar, dt);
      closestId =
        NATIVITY_PIECES.filter(
          (p) => !progress.collected[p.id] && canCollectNativityPiece(avatar, p.id),
        ).sort(
          (a, b) =>
            Math.hypot(a.x - avatar.x, a.y - avatar.y) - Math.hypot(b.x - avatar.x, b.y - avatar.y),
        )[0]?.id ?? -1;
      if (interact) {
        interact.disabled = closestId < 0 || busy;
        interact.textContent = closestId < 0 ? '조각 가까이 걸어가요' : '반짝이는 조각 살펴보기';
      }
      const move = JSON.stringify([
        Math.round(avatar.x),
        Math.round(avatar.y),
        avatar.direction,
        avatar.walking,
      ]);
      if (move !== lastMove && elapsed - moveSent > 0.12) {
        lastMove = move;
        moveSent = elapsed;
        ctx.onMove?.({
          x: avatar.x,
          y: avatar.y,
          direction: avatar.direction,
          walking: avatar.walking,
        });
      }
      draw();
    }
  };
  update.setPeers = (value) => {
    peers = Array.isArray(value)
      ? value.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
      : [];
  };
  update.setCoopState = accept;
  update.getProgress = () => normalizeNativityProgress(progress);
  update.getAvatar = () => ({ ...avatar });
  ctx.onCleanup(() => {
    disposed = true;
    for (const remove of listeners) remove();
    unsubscribe?.();
    music.destroy();
    bellAudio?.close?.().catch?.(() => {});
    keys.clear();
    route = [];
    canvas = null;
    g = null;
    root.remove?.();
    controls.remove?.();
    ctx.field.classList.remove('nq-field');
    ctx.footer.classList.remove('nq-footer');
  });
  for (const p of NATIVITY_PIECES) if (progress.collected[p.id]) remember(p.id);
  render();
  return update;
}
