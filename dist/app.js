import { journeySession } from './party-client.js';
import { GAMES4 } from './party-core.js';
import { openSnowGame, snowThumbnail } from './snow-games.js';
let partyBridge,
  inJourney = false;
import { asset } from './local-assets.js';
import { createWorld } from './walk-world.js';
import { drawPortrait } from './avatar.js';
import { GAMES, openGame } from './games.js';
import { FIREBASE_JOIN_TIMEOUT_MS } from './firebase-config.js';
import { connectTown, townBackend, getEventInfo } from './town-net.js';
import { CHURCH_NAME, travelStops, WIDTH, HEIGHT } from './winter-map.js';
import { openWardrobe } from './wardrobe.js';
import { EMOTIONS } from './avatar.js';
import { CHURCH_CAPACITY, makeKey, roomName } from './room-core.js';
import { standings } from './standings.js';
import { SANCTUARY_PEWS, SANCTUARY_SEATS } from './sanctuary-layout.js';
import {
  chooseRoom,
  extractRoom,
  inviteTargets,
  renderInviteQR,
  EVENT_ROOM,
} from './room-entry.js';
import { createCarolAudio, musicSettings, carolTitle } from './carol-audio.js';
import { createTreeEditor, treeStudio } from './tree-decorations.js';
import { TREE_LABELS as labels, TREE_COLORS as paints } from './tree-layout.js';
import { recordPoints, isBetterRecord, ARCADE_SCORE_TARGETS, formatRecord } from './score-rules.js';
import { CHRISTMAS_VERSES as notes } from './christmas-verses.js';
import { progress as noteProgress } from './verse-progress.js';
import { deviceKey, deviceScore, deviceLabel, townTips } from './arcade-start.js';
// Successful actions can arrive before the next LAN / Peer room snapshot.
const acknowledged = new Map();
function journal() {
  const uid = getId();
  const own = { ...state.ribbons?.[uid] };
  for (const [id, n] of acknowledged) {
    if (n.ownerId !== uid || own[id]) acknowledged.delete(id);
    else own[id] = n;
  }
  return noteProgress({ ...state.ribbons, [uid]: own }, uid, localOnly());
}
import { NATIVITY_LICENSE_NOTICE, NATIVITY_TEXTS } from './nativity-texts.js';

const $ = (id) => document.getElementById(id);
const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const icon = (name) => '<i data-lucide="' + name + '"></i>';
const icons = () => window.lucide?.createIcons({ attrs: { 'aria-hidden': 'true' } });
const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
let memoryOnly = false;
const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    memoryOnly = true;
  }
};
let room = '',
  invitePromise = null,
  inviteChoice = 0,
  lastCarolTime = -1,
  lastCarolPlayer = '';
let treeEditor = null;
let eventDeskTimer = null;
const RANKED_GAMES = GAMES;
const AREAS = { plaza: '별빛 마을', church: CHURCH_NAME + ' 예배당', cafe: '코코아 카페' };
const chatPanel = $('chat-panel');

let lastTravelId = null;
const collectingRibbons = new Set();
let serverOffset = 0;
const roomNow = () => Date.now() + serverOffset;
const eventName = () => state.event?.name || room;
const winterNames = ['눈꽃', '별빛', '은빛', '겨울', '솔잎', '달빛', '초롱', '새벽'];
const friendlyNames = [
  '토끼',
  '여우',
  '사슴',
  '다람',
  '고미',
  '새롬',
  '나래',
  '하루',
  '별이',
  '모모',
];
const chooseNamePart = (list) => list[Math.floor(Math.random() * list.length)];
let profile = {
  name: chooseNamePart(winterNames) + chooseNamePart(friendlyNames),
  color: '#ce5d56',
  hat: 'santa',
  skin: '#f2c5a5',
  hair: '#4c3441',
  ...read('town-appearance', {}),
};
let state = { players: [], chat: [], scores: [], ornaments: [], round: null, hostId: null };
let connection,
  soloPreview = false,
  status = 'connecting',
  gameSession = null,
  currentModal = '',
  seenRound = '',
  restoreSpawn = true,
  chatVersion = '',
  decorVersion = '',
  toastTimer;
const entered = Date.now(),
  dialog = $('town-dialog'),
  gamesById = Object.fromEntries(GAMES.map((g) => [g.id, g]));
const getId = () => connection?.id;
const self = () => state.players.find((p) => p.id === getId());
const host = () => !!getId() && state.hostId === getId();
const localOnly = () => soloPreview || status === 'local';
const hostViewport = matchMedia('(min-width: 960px)');
const hostDocked = () => dialog.open && dialog.classList.contains('host-docked');
const blocksWalk = () =>
  dialog.open && (!hostDocked() || !!document.querySelector('.event-projector[open]'));

function showEventDesk() {
  clearInterval(eventDeskTimer);
  const stages = [
    ['환영과 캐릭터 꾸미기', 5],
    ['마을 산책과 쪽지 찾기', 15],
    ['세 종목 성탄 경기', 20],
    ['함께 말씀 읽기', 15],
    ['찬양과 단체 사진', 5],
  ];
  const key = 'christmas-town:event-flow:' + room;
  let flow = read(key, { index: 0, startedAt: null, elapsed: 0 });
  const elapsed = () => flow.elapsed + (flow.startedAt ? Date.now() - flow.startedAt : 0);
  const persist = () => save(key, flow);
  show(
    'event-desk',
    '함께하는 60분 성탄 축제',
    'sparkles',
    '<p class="modal-desc">PC 한 대를 큰 화면에 연결해도 진행할 수 있어요. 각 순서는 언제든 쉬거나 앞뒤로 바꿀 수 있습니다.</p><ol class="event-agenda">' +
      stages
        .map(
          (s, i) =>
            '<li class="' +
            (i === flow.index ? 'current' : '') +
            '"><button data-stage="' +
            i +
            '"><b>' +
            s[0] +
            '</b><span>' +
            s[1] +
            '분</span></button></li>',
        )
        .join('') +
      '</ol><div class="event-clock"><strong id="event-clock-value"></strong><button id="event-pause" class="btn subtle">' +
      (flow.startedAt ? '잠깐 쉬기' : '타이머 시작') +
      '</button></div><div class="modal-actions"><button id="desk-games" class="btn gold">미니게임</button><button id="desk-notes" class="btn subtle">말씀 수첩</button><button id="desk-church" class="btn subtle">예배당으로</button></div><p class="modal-note">진행 시계는 이 기기에 저장돼요. 본경기와 단체 이동은 행사 진행에서 시작하세요.</p>',
  );
  const updateClock = () => {
    if (currentModal !== 'event-desk') {
      clearInterval(timer);
      return;
    }
    const sec = Math.floor(elapsed() / 1000);
    $('event-clock-value').textContent =
      stages[flow.index][0] +
      ' · ' +
      Math.floor(sec / 60) +
      ':' +
      String(sec % 60).padStart(2, '0') +
      ' / ' +
      stages[flow.index][1] +
      '분';
  };
  const timer = setInterval(updateClock, 500);
  eventDeskTimer = timer;
  updateClock();
  dialog.querySelectorAll('[data-stage]').forEach(
    (b) =>
      (b.onclick = () => {
        flow = { index: Number(b.dataset.stage), startedAt: null, elapsed: 0 };
        persist();
        showEventDesk();
      }),
  );
  $('event-pause').onclick = () => {
    flow.elapsed = elapsed();
    flow.startedAt = flow.startedAt ? null : Date.now();
    persist();
    showEventDesk();
  };
  $('desk-games').onclick = showCafeGames;
  $('desk-notes').onclick = showJournal;
  $('desk-church').onclick = () => {
    changeArea('church');
  };
}
function connectionUI() {
  const alone = localOnly();
  $('online').textContent = alone
    ? '혼자 둘러보기'
    : status === 'ended'
      ? '모임 마감'
      : status === 'reconnecting'
        ? '재연결 중'
        : status === 'offline'
          ? '연결 끊김'
          : status === 'connecting'
            ? '접속 중'
            : state.players.length + '명 접속';
  $('host-btn').hidden = alone || !host();
  $('town-name').textContent = state.event?.name || '크리스마스 타운';
  $('chat-input').disabled = $('chat-send').disabled =
    alone ||
    (state.chatPaused && !host()) ||
    !!state.closed ||
    ['offline', 'reconnecting', 'ended'].includes(status);
  for (const b of chatPanel.querySelectorAll('[data-greeting]'))
    b.disabled = $('chat-input').disabled;
  $('chat-input').placeholder =
    state.chatPaused && host()
      ? '진행자 공지를 입력하세요'
      : state.chatPaused
        ? '진행자가 채팅을 잠시 멈췄어요'
        : alone
          ? '함께 모인 방에서 대화할 수 있어요'
          : '따뜻한 인사를 건네 보세요';
  const note = $('town-connection-note');
  note.textContent =
    status === 'signaling'
      ? '새 참가자를 받을 수 있도록 초대 연결을 복구 중이에요. 이 화면을 열어 두세요.'
      : status === 'ended'
        ? '모임을 마쳤어요. 함께해 주셔서 감사해요.'
        : status === 'reconnecting'
          ? '마을에 다시 연결하고 있어요. 연결되면 친구들과의 활동과 기록 저장이 이어져요.'
          : status === 'offline'
            ? connection?.mode === 'peer'
              ? '진행자와 다시 연결 중이에요. 진행자가 화면을 닫았다면 새 모임의 QR을 찍어 주세요.'
              : '인터넷 연결을 확인해 주세요. 연결이 돌아오면 마을에 다시 입장해요.'
            : '';
  note.hidden = !note.textContent;
  if (connection?.mode === 'peer') {
    const message =
      status === 'signaling'
        ? '초대 연결을 복구하고 있어요. 진행자 화면을 닫지 마세요.'
        : status === 'reconnecting' || status === 'offline'
          ? '진행자와 다시 연결하면 초대할 수 있어요.'
          : state.closed || status === 'ended'
            ? '모임을 마감했어요. 새로 입장할 수 없어요.'
            : '';
    for (const box of document.querySelectorAll('.event-qr-card, .event-projector-body')) {
      box.querySelector('.event-qr-image').hidden = !!message;
      const warning = box.querySelector('[data-invite-warning]');
      if (warning) {
        warning.textContent = message;
        warning.hidden = !message;
      }
      for (const button of box.querySelectorAll('.event-copy,[data-expand]'))
        button.disabled = !!message;
    }
  }
}
function showPreviewInfo() {
  show(
    'preview',
    '혼자 둘러보기',
    'sparkles',
    '<p class="modal-desc">지금은 혼자 즐기는 마을이에요. 다른 기기와 대화하거나 같은 경기에 참여하지 않으며, 기록은 이 브라우저에만 남아요.</p><a class="btn gold" href="' +
      esc(location.href.split(/[?#]/)[0]) +
      '">모임 선택으로</a>',
  );
}
let activeArea = 'plaza',
  screenVersion = 0,
  wardrobeOpen = false,
  areaPending = false;
const inChurch = () => activeArea === 'church';
function toast(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').classList.add('show');
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2600);
}
async function send(type, payload = {}, quiet = false) {
  if (!connection) {
    if (!quiet) toast('마을에 입장하고 있어요. 잠시 후 다시 눌러 주세요.');
    return false;
  }
  try {
    const result = await connection.send(type, payload);
    if (result?.ok === false) {
      if (!quiet) toast(result.error);
      return false;
    }
    return true;
  } catch {
    if (!quiet) toast('연결을 확인한 뒤 다시 시도해 주세요.');
    return false;
  }
}
const prefs = ['large-text', 'simple-map', 'still'];
for (const key of prefs) document.documentElement.classList.toggle(key, read('town-' + key, false));
let photoMode = false,
  food = '',
  eatAt = 0,
  warmUntil = 0,
  warmed = false,
  miniMap = read('town-mini-map', true),
  chimes;
let walked = read('town-hint-35', false);
function dismissHint(used = false) {
  $('move-tip').hidden = true;
  if (used === true && !walked) {
    walked = true;
    save('town-hint-35', true);
  }
}
function learnWalk() {
  const tip = $('move-tip');
  if (inJourney || walked || gameSession || dialog.open) return;
  tip.hidden = false;
  tip.textContent = navigator.maxTouchPoints
    ? '왼쪽 원으로 걷기 · 길을 톡 · 밀어 보기  ×'
    : '클릭으로 걷기 · 화면을 밀어 둘러보기  ×';
  tip.onclick = () => dismissHint(true);
  setTimeout(dismissHint, 9000);
}
function settings() {
  const items = prefs.map((k, i) => {
    const on = document.documentElement.classList.contains(k);
    return [
      ['큰 글씨', '간편 지도', '움직임 줄이기'][i] + (on ? ' · 켜짐' : ' · 꺼짐'),
      ['type', 'map', 'wind'][i],
      () => {
        document.documentElement.classList.toggle(k, !on);
        save('town-' + k, !on);
        if (k === 'simple-map') {
          world.swapRenderer();
          if (!on && $('village').dataset.render !== '3d')
            toast('이 기기에서는 간편 지도를 사용해요.');
        }
        settings();
      },
    ];
  });
  const muted = effectsMuted();
  items.push(
    [
      muted ? '게임 효과음 켜기' : '게임 효과음 끄기',
      'volume-2',
      () => {
        try {
          localStorage.setItem('christmas-town:effects', muted ? 'on' : 'off');
        } catch {
          toast('설정을 저장할 수 없어요.');
        }
        settings();
      },
    ],
    [music.enabled() ? '음악 끄기' : '음악 켜기', 'music', toggleMusic, 'settings-music'],
    ['이용 안내', 'circle-help', () => showHelp(true)],
  );
  showActions(
    'settings',
    '화면과 소리',
    'settings',
    items,
    '<p class="modal-note">간편 지도에서는 화면을 밀어 이동할 곳을 살펴보세요. 현재 ' +
      ($('village').dataset.render === 'map' ? '간편 지도' : '3D 마을') +
      '로 보고 있어요.</p>',
  );
  mountMusic($('dialog-body'), false);
}
function effectsMuted() {
  try {
    return localStorage.getItem('christmas-town:effects') === 'off';
  } catch {
    return true;
  }
}
function photo(v) {
  if (v && hostDocked()) dismiss();
  photoMode = v;
  if (v) {
    dismissHint();
    $('toast').classList.remove('show');
  }
  $('plaza').classList.toggle('photo-mode', v);
  world.setPhoto?.(v);
  $('village').focus({ preventScroll: true });
}
function ring() {
  world.emote('♪ ♫');

  try {
    if (localStorage.getItem('christmas-town:effects') === 'off') return;
    chimes ??= new AudioContext();
    chimes.resume().catch(() => {});
    [523.25, 659.25, 784, 1046.5].forEach((hz, i) => {
      const o = chimes.createOscillator(),
        g = chimes.createGain(),
        t = chimes.currentTime + i * 0.21;
      o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
      o.connect(g);
      g.connect(chimes.destination);
      o.start(t);
      o.stop(t + 1.8);
    });
  } catch {}
}
function showVista() {
  show(
    'vista',
    '베들레헴 언덕 · 마을 전망대',
    'mountain-snow',
    '<canvas id="town-view" class="town-exhibit" width="1837" height="856" aria-label="우리가 꾸민 트리와 교회가 보이는 마을 야경"></canvas><p class="modal-desc">창마다 하나둘 불이 켜졌어요. 우리가 장식한 트리도 보이나요?</p><div class="modal-actions"><button class="btn gold" id="vista-star">별빛 날리기</button><button class="btn subtle" id="vista-photo">풍경 저장</button></div>',
  );
  const canvas = world.capture(true);
  canvas.className = 'town-exhibit';
  canvas.setAttribute('aria-label', '베들레헴 언덕에서 바라본 마을');
  $('town-view').replaceWith(canvas);
  $('vista-star').onclick = () => gameInfo('starlight');
  $('vista-photo').onclick = () => savePhoto(canvas);
}
function savePhoto(canvas) {
  const fallback = () => toast('사진을 저장할 수 없어요. 기기의 화면 캡처를 이용해 주세요.');
  try {
    canvas.toBlob((blob) => {
      if (!blob) return fallback();
      const a = document.createElement('a');
      a.download = 'christmas-town-' + Date.now() + '.png';
      a.href = URL.createObjectURL(blob);
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    });
  } catch {
    fallback();
  }
}

const actionLabels = {
  stand: '일어나기',
  church: '입장하기',
  cafe: '입장하기',
  exit: '나가기',
  seat: '앉기',
  rest: '앉기',
  bell: '울리기',
  book: '읽기',
  pulpit: '읽기',
  ribbon: '읽기',
  tree: '꾸미기',
  instrument: '연주하기',
  ranking: '순위 보기',
  journey: '입장하기',
};
const action = $('near-action'),
  snack = $('town-food');
function renderAction(g, hidden) {
  $('town-actions').hidden = !!(hidden || dialog.open);
  action.hidden = !g;
  if (g && action.dataset.id !== g.id) {
    action.dataset.id = g.id;
    action.firstElementChild.textContent = g.label || '';
    action.lastElementChild.textContent =
      g.kind === 'treat'
        ? g.id === 'drink'
          ? '코코아 받기'
          : '군고구마 받기'
        : actionLabels[g.kind] ||
          (g.kind === 'games' || GAMES4.some((game) => game.id === g.kind)
            ? '게임 보기'
            : '구경하기');
    action.setAttribute(
      'aria-label',
      [g.label, action.lastElementChild.textContent].filter(Boolean).join(' '),
    );
  }
  snack.hidden = !food || !!eatAt;
  const left = warmUntil - Date.now();
  $('warm').hidden = left <= 0;
  if (left > 0 && $('warm').dataset.remaining !== String(Math.ceil(left / 200))) {
    $('warm').dataset.remaining = Math.ceil(left / 200);
    $('warm').style.setProperty('--time', $('warm').dataset.remaining + '%');
  }
}
action.onclick = () => world.interact(action.dataset.id);
function eat() {
  if (!food || eatAt || !world || inJourney || gameSession) return;
  eatAt = Date.now();
  snack.hidden = true;
  world.setFood(food, eatAt, warmUntil);
  setTimeout(() => {
    food = '';
    eatAt = 0;
    warmUntil = Date.now() + 20000;
    world?.setFood(food, 0, warmUntil);
    if (!warmed) {
      warmed = true;
      toast('몸이 따뜻해졌어요');
    }
  }, 1000);
}
snack.onclick = eat;
import { drawSnack } from './town-snack.js';
function receiveFood(kind = 'cocoa') {
  if (eatAt) return;
  food = kind;
  snack.setAttribute('aria-label', food === 'potato' ? '군고구마 먹기' : '코코아 마시기');
  const ctx = snack.firstElementChild.getContext('2d');
  ctx.clearRect(0, 0, 96, 96);
  drawSnack(ctx, food, 48, 57, 2);
  world.setFood(food, 0, warmUntil);
}

function makeScene(area) {
  const canvas = $('village');
  const config = {
    onAction: renderAction,
    touchMode: () => matchMedia('(pointer:coarse)').matches,
    openMap: showMap,
    isJourneyOpen: () => soloPreview || !!partyBridge?.isOpen?.(),
    interact: () => dismissHint(),
    onWalk: () => dismissHint(true),
    profile: { ...profile, id: getId() },
    isPaused: () =>
      inJourney || !connection || blocksWalk() || !!gameSession || wardrobeOpen || areaPending,
    isPlaying: () => inJourney || !!gameSession,
    getState: () => state,
    onStatus: (label) => {
      const status = $('walk-status');
      status.hidden = !label;
      status.textContent = label ? label + '　×' : '';
      status.setAttribute('aria-label', label + ' 이동 취소');
    },
    onMove: (position) => {
      if (area === activeArea) return send('move', { ...position, area }, true);
    },
    onInteract: (kind, value) => {
      if (kind === 'region' && area === activeArea) {
        $('scene-name').textContent = value;
        $('world-card').setAttribute('aria-label', value);
        return;
      }
      if (photoMode) return;
      if (blocksWalk() || gameSession || wardrobeOpen || area !== activeArea) return;
      if (kind === 'church') return changeArea('church');
      if (kind === 'cafe') return changeArea('cafe');
      if (kind === 'exit') return changeArea('plaza');
      if (kind === 'games') return showCafeGames();
      if (kind === 'journey') return openJourney();
      if (isSnow(kind)) return gameInfo(kind);
      if (kind === 'ribbon') return collectRibbon(value);
      if (kind === 'seat') return chooseSeat(value);
      if (kind === 'stand') return send('stand');
      if (kind === 'pulpit') return showDaily();
      if (kind === 'instrument') return performInstrument(value);
      if (kind === 'ranking') return showRanking();
      if (kind === 'tree') return showTree();
      if (Object.hasOwn(gamesById, kind)) return gameInfo(kind);

      if (kind === 'hint') return toast(value);
      if (kind === 'bell') {
        ring();
        return toast('작은 종소리가 마을에 울려 퍼져요.');
      }
      if (kind === 'treat') return receiveFood(value);
      if (kind === 'book') return showJournal();
      if (kind === 'view') return showVista();
      if (kind === 'discovery')
        return show(
          'discovery',
          value.title,
          'sparkles',
          (value.image
            ? '<img alt="" class="town-exhibit" src="' + esc(asset(value.image)) + '">'
            : '') +
            '<p class="passage">' +
            esc(value.text) +
            '</p>',
        );
    },
  };
  const scene = createWorld(canvas, config, area);
  scene.setZoom?.(1);
  scene.setPhoto?.(photoMode);
  scene.setFood(food, eatAt, warmUntil);
  scene.setMini?.(miniMap);
  return scene;
}
let world = makeScene('plaza');
let journey = null;
function seekVerse(v) {
  dismiss();
  if (v.area === activeArea) {
    world.go('note:' + v.id);
    return;
  }
  changeArea(v.area, 'note:' + v.id);
}
$('walk-status').onclick = () => {
  journey = null;
  world.cancel();
};
$('outdoors').onclick = () => world.go('exit', false);
$('camera-center').onclick = () => world.center();
async function changeArea(area, follow = null) {
  if (areaPending || !Object.hasOwn(AREAS, area)) return;
  areaPending = true;
  world.cancel();
  journey = follow ? { area, id: follow } : null;
  try {
    if (await send('enterArea', { area })) {
      dismiss();
      $('village').focus({ preventScroll: true });
    } else journey = null;
  } finally {
    areaPending = false;
  }
}
function switchArea(area) {
  world.destroy();
  activeArea = area;
  $('outdoors').hidden = area === 'plaza';
  lastCarolTime = -1;
  lastCarolPlayer = '';
  music.area(area);
  const inside = inChurch();
  $('stage').classList.toggle('is-sanctuary', inside);
  $('scene-name').textContent = AREAS[area];
  $('village').setAttribute(
    'aria-label',
    inside
      ? '예배당 안. 빈 의자를 눌러 앉거나 강단과 악기를 눌러 보세요.'
      : area === 'cafe'
        ? '코코아 카페. 카운터에서 코코아를 받고 오락기에서 게임을 골라요.'
        : '별빛 마을. 화면을 누르거나 방향키로 걸어요.',
  );
  $('world-card').setAttribute('aria-label', $('scene-name').textContent);
  $('move-tip').textContent = inside
    ? '빈 의자를 눌러 앉기'
    : area === 'cafe'
      ? '카운터에서 코코아 받기'
      : '건물이나 길을 한 번 눌러요';
  world = makeScene(area);
  restoreSpawn = true;
  decorVersion = '';
}
async function collectRibbon({ id, position }) {
  const before = journal();
  if (collectingRibbons.has(id) || before.mine[id]) return;
  const first = !before.personal;
  collectingRibbons.add(id);
  try {
    const origin = activeArea;
    if (await send('ribbonCollect', { ribbonId: id, position, area: activeArea })) {
      acknowledged.set(id, {
        ownerId: getId(),
        location: id,
        name: profile.name,
        earnedAt: roomNow(),
      });
      $('note-count').textContent = '말씀 ' + journal().personal + '/12';
      if (first) {
        $('daily').classList.add('first-discovery');
        setTimeout(() => $('daily').classList.remove('first-discovery'), 1800);
      }
      if (origin === activeArea && !blocksWalk() && !gameSession && !wardrobeOpen && !photoMode)
        showVerse(id);
      else toast(first ? firstDiscovery : '말씀 수첩에 쪽지를 담았어요.');
    }
  } finally {
    collectingRibbons.delete(id);
  }
}
function seatName(index) {
  const seat = SANCTUARY_SEATS[index];
  return seat
    ? '앞에서 ' +
        (seat.row + 1) +
        '열 · ' +
        (seat.side === 'left' ? '왼쪽' : '오른쪽') +
        ' 장의자 · ' +
        (seat.position + 1) +
        '번'
    : '좌석';
}
async function chooseSeat(index) {
  if (await send('seat', { seat: index })) {
    if (currentModal === 'seats') dismiss();
    toast(seatName(index) + ' 자리에 앉았어요.');
  } else {
    showSeats();
    toast('다른 빈자리를 골라 주세요.');
  }
}
function updateSeatMap() {
  if (!$('seat-grid')) return;
  const people = state.players.filter((p) => p.area === 'church');
  const occupied = new Map(people.filter((p) => p.seat != null).map((p) => [p.seat, p]));
  const mySeat = self()?.seat;
  $('seat-status').textContent =
    '예배당 ' +
    people.length +
    ' / ' +
    CHURCH_CAPACITY +
    '명 · ' +
    (mySeat == null ? '빈 의자를 골라 앉으세요.' : '내 자리 ' + seatName(mySeat));
  for (const button of $('seat-grid').querySelectorAll('button')) {
    const n = Number(button.dataset.seat),
      who = occupied.get(n);
    button.disabled = !!who;
    button.classList.toggle('own-seat', who?.id === getId());
    const label =
      seatName(n) +
      ' · ' +
      (who ? (who.id === getId() ? '내 자리' : who.name + ' 착석') : '빈자리');
    button.title = label;
    button.setAttribute('aria-label', label);
  }
  $('stand-up').hidden = mySeat == null;
}
function showSeats() {
  let rows = '';
  for (let r = 0; r < 5; r++) {
    const pews = SANCTUARY_PEWS.filter((pew) => pew.row === r)
      .map(
        (pew) =>
          '<div class="seat-pew" role="group" aria-label="' +
          (r + 1) +
          '열 ' +
          (pew.side === 'left' ? '왼쪽' : '오른쪽') +
          ' 장의자">' +
          '<span class="seat-pew-label">' +
          (r + 1) +
          '열 · ' +
          (pew.side === 'left' ? '왼쪽' : '오른쪽') +
          '</span>' +
          pew.seatIds
            .map(
              (index) =>
                '<button type="button" data-seat="' +
                index +
                '">' +
                (SANCTUARY_SEATS[index].position + 1) +
                '</button>',
            )
            .join('') +
          '</div>',
      )
      .join('');
    rows += '<div class="seat-row">' + pews + '</div>';
  }
  show(
    'seats',
    '예배당 좌석',
    'armchair',
    '<p class="seat-status" id="seat-status"></p><div class="seat-map"><div class="seat-front">설교 강단</div><div id="seat-grid">' +
      rows +
      '</div><div class="seat-legend"><span>빈자리</span><span>착석</span><span>내 자리</span></div></div><div class="modal-actions"><button class="btn gold" id="stand-up">자리에서 일어나기</button></div>',
  );
  $('seat-grid').onclick = (e) => {
    const seat = e.target.closest('[data-seat]');
    if (seat && !seat.disabled) chooseSeat(Number(seat.dataset.seat));
  };
  $('stand-up').onclick = async () => {
    if (await send('stand')) dismiss();
  };
  updateSeatMap();
}
function showEmotions() {
  show(
    'emotions',
    '감정표현',
    'smile',
    '<div class="emotion-grid">' +
      EMOTIONS.map(
        (e) =>
          '<button class="emotion-option" data-emote="' +
          esc(e.id) +
          '">' +
          icon(e.icon) +
          '<span>' +
          esc(e.label) +
          '</span></button>',
      ).join('') +
      '</div>',
  );
  $('dialog-body')
    .querySelectorAll('[data-emote]')
    .forEach(
      (b) =>
        (b.onclick = () => {
          const emote = EMOTIONS.find((e) => e.id === b.dataset.emote);
          dismiss();
          gesture(emote.text);
        }),
    );
}
const bandInstruments = [
  ['드럼', 'drum'],
  ['건반', 'piano'],
  ['통기타', 'guitar'],
  ['베이스', 'music-2'],
];
function showInstruments() {
  show(
    'band',
    '예배당 밴드',
    'music-2',
    '<p class="modal-desc">악기를 고르면 예배당에서 캐럴 한 곡이 반복돼요. 음악을 켠 친구들도 같은 연주를 들어요.</p><div class="instrument-grid">' +
      bandInstruments
        .map(
          ([name, mark]) =>
            '<button class="instrument-key" data-instrument="' +
            name +
            '">' +
            icon(mark) +
            '<span>' +
            name +
            '<small>' +
            carolTitle(name) +
            '</small></span></button>',
        )
        .join('') +
      '</div>',
  );
  $('dialog-body')
    .querySelectorAll('[data-instrument]')
    .forEach((b) => (b.onclick = () => performInstrument(b.dataset.instrument)));
}
let lastInstrumentTime = 0;
async function performInstrument(name) {
  if (!bandInstruments.some(([n]) => n === name) || performance.now() - lastInstrumentTime < 280)
    return;
  lastInstrumentTime = performance.now();
  await music.unlock();
  if (await send('instrument', { name })) toast(carolTitle(name) + ' · ' + name + ' 연주');
}
function invalidateLaunch() {
  screenVersion++;
}
// A docked host can still walk, visit rooms and play. Small screens use
// the same controls as a modal drawer, with native focus and Escape handling.
function presentDialog(key) {
  const drawer = key === 'host' && host() && !localOnly();
  const dock = drawer && hostViewport.matches;
  if (dialog.open && dock !== hostDocked()) dialog.close();
  dialog.classList.toggle('host-drawer', drawer);
  dialog.classList.toggle('host-docked', dock);
  $('host-btn').setAttribute('aria-expanded', String(drawer));
  if (!dialog.open) {
    if (dock) dialog.show();
    else dialog.showModal();
  }
}
function resizeHostMenu() {
  if (
    !dialog.open ||
    currentModal !== 'host' ||
    localOnly() ||
    document.querySelector('.event-projector[open]')
  )
    return;
  const previous = dialog.scrollTop;
  presentDialog('host');
  dialog.scrollTop = previous;
}
hostViewport.addEventListener('change', resizeHostMenu);
function show(key, title, mark, html) {
  if (key !== 'host' || !hostDocked()) {
    world?.resetInput?.();
    dismissHint();
  }
  if (key === 'chat' || key === 'menu' || key === 'travel' || key === 'map') world?.cancel();

  $('chat-home').append(chatPanel);
  treeEditor?.destroy();
  treeEditor = null;
  screenVersion++;
  currentModal = key;
  $('dialog-title').textContent = title;
  $('dialog-icon').innerHTML = icon(mark);
  $('dialog-body').innerHTML = html;
  presentDialog(key);
  dialog.scrollTop = 0;
  icons();
}
function dismiss() {
  screenVersion++;
  if (dialog.open) dialog.close();
}
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  $('host-btn').setAttribute('aria-expanded', 'false');
  $('chat-home').append(chatPanel);
  treeEditor?.destroy();
  treeEditor = null;
  currentModal = '';
  invalidateLaunch();
});
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dismiss();
  }
});
$('dialog-x').onclick = dismiss;
function refreshProfile() {
  world.setProfile({ ...profile, id: getId() });
}
function showActions(key, title, mark, items, intro = '') {
  show(
    key,
    title,
    mark,
    intro +
      '<div class="town-modal-grid">' +
      items
        .map(
          ([label, symbol], i) =>
            '<button class="btn subtle" type="button" data-town-action="' +
            i +
            '">' +
            icon(symbol) +
            esc(label) +
            '</button>',
        )
        .join('') +
      '</div>',
  );
  dialog.querySelectorAll('[data-town-action]').forEach((button) => {
    const [, , run, id] = items[Number(button.dataset.townAction)];
    if (id) button.id = id;
    button.onclick = run;
  });
}
import { places, drawMap, mapPlaceAt } from './town-map.js';
import { goals } from './scene-navigation.js';
function closestSeat() {
  const me = world.snapshot(),
    full = new Set(state.players.filter((p) => p.area === 'church').map((p) => p.seat));
  const dist = (s) => Math.hypot(s.standX - me.x, s.standY - me.y);
  const seat = SANCTUARY_SEATS.filter((s) => !full.has(s.id)).sort((a, b) => dist(a) - dist(b))[0];
  if (!seat) return toast('지금은 빈자리가 없어요.');
  dismiss();
  world.go('seat:' + seat.id, false);
}
function goHost() {
  const leader = state.players.find((p) => p.id === state.hostId);
  if (!leader || gameSession || areaPending) return toast('지금은 진행자에게 이동할 수 없어요.');
  if (leader.area !== activeArea) return changeArea(leader.area);
  dismiss();
  world.go({ x: leader.x, y: leader.y });
}
function showTravel() {
  const items = [
    ['예배당', 'church', () => (activeArea === 'church' ? showSeats() : changeArea('church'))],
    ['카페', 'coffee', () => (activeArea === 'cafe' ? showCafeGames() : changeArea('cafe'))],
    [
      '트리 꾸미기',
      'tree-pine',
      () => {
        if (activeArea !== 'plaza') return changeArea('plaza', 'tree');
        dismiss();
        world.go('tree');
      },
    ],
    ['언약의 여정', 'compass', visitJourney],
    ['게임', 'gamepad-2', showCafeGames],
    ['말씀', 'book-open', showJournal],
    ['지도', 'map', showMap],
  ];
  if (inChurch())
    items.unshift(
      self()?.seat != null
        ? ['내 자리 · 일어나기', 'armchair', showSeats]
        : ['가까운 빈자리에 앉기', 'armchair', closestSeat],
      ['좌석 고르기', 'armchair', showSeats],
    );
  if (activeArea !== 'plaza') items.push(['별빛 마을로', 'door-open', () => changeArea('plaza')]);
  if (!localOnly() && !host()) items.push(['진행자와 같은 장소로 이동', 'users', goHost]);
  showActions('travel', '장소 이동', 'map-pin', items);
}
function showMap() {
  const items = [
    [
      '내 위치로 돌아가기',
      'locate-fixed',
      () => {
        dismiss();
        world.center();
      },
    ],
  ];
  if (activeArea === 'plaza') {
    for (const [id, s, label] of places)
      items.push([
        s + ' ' + label,
        'map-pin',
        () => {
          dismiss();
          world.go(id);
        },
      ]);
  }
  items.push(['장소 더 보기', 'map', showAllStops]);
  showActions(
    'map',
    '마을 지도',
    'map',
    items,
    '<p class="modal-note">' +
      (activeArea === 'plaza'
        ? '빨간 화살표는 나 · 파란 점은 친구 · ✓ 찾은 말씀'
        : '현재 위치 · ' + esc(AREAS[activeArea]) + ' · 광장으로 나가면 지도에 내 위치가 보여요.') +
      '</p><canvas class="atlas" id="atlas" width="760" height="488" aria-label="마을 지도. 아래에서 장소를 골라도 돼요."></canvas>',
  );
  const c = $('atlas'),
    here = activeArea === 'plaza' ? world.snapshot() : { x: -1, y: -1 };
  drawMap(
    c.getContext('2d'),
    0,
    0,
    c.width,
    c.height,
    here,
    state.players,
    here.yaw,
    new Set(Object.keys(state.ribbons?.[getId()] || {})),
    true,
    soloPreview || !!partyBridge?.isOpen?.(),
  );
  c.onclick = (e) => {
    const box = c.getBoundingClientRect(),
      x = (e.clientX - box.x) / box.width,
      y = (e.clientY - box.y) / box.height;
    const labelled = mapPlaceAt(c.getContext('2d'), x, y);
    let nearest = null,
      best = Infinity;
    for (const [id] of places) {
      const at = goals.plaza.get(id).at,
        d = Math.hypot((at.x - x) * box.width, (at.y - y) * box.height);
      if (d < best) {
        best = d;
        nearest = id;
      }
    }
    if (labelled) nearest = labelled;
    else if (best > Math.max(28, box.width * 0.075)) return;
    if (activeArea !== 'plaza') return changeArea('plaza', nearest);
    dismiss();
    world.go(nearest);
  };
}
function showAllStops() {
  const items = Object.entries(AREAS)
    .filter(([area]) => area !== activeArea)
    .map(([area, label]) => [
      label + ' 입장',
      { plaza: 'tree-pine', church: 'church', cafe: 'coffee' }[area],
      () => changeArea(area),
    ]);
  const quick = {
    plaza: [
      ['트리 꾸미기', 'tree-pine', 'tree'],
      ['언약의 여정', 'compass', 'journey'],
      ['눈길 스키', 'mountain-snow', 'ski'],
      ['펭귄 볼링', 'circle-dot', 'bowling'],
      ['번개 두더지', 'zap', 'reaction'],
      ['예물 뽑기', 'gift', 'gifts'],
      ['별빛 날리기', 'star', 'starlight'],
      ['선물탑 쌓기', 'boxes', 'tower'],
      ['군고구마 장터', 'flame', 'market'],
      ['광장 벤치', 'armchair', 'bench:1'],
      ['마을 전망대', 'mountain-snow', 'view'],
      ['순위 게시판', 'trophy', 'ranking'],
    ],
    cafe: [
      ['코코아 받기', 'coffee', 'drink'],
      ['오락기', 'gamepad-2', 'games'],
      ['왼쪽 테이블', 'armchair', 'chair:0'],
      ['오른쪽 테이블', 'armchair', 'chair:1'],
      ['난롯가', 'flame', 'hearth'],
      ['책장', 'book-open', 'book'],
    ],
    church: [
      ['구유 전시', 'star', 'manger'],
      ['설교 강단', 'book-open', 'pulpit'],
      ['건반 연주', 'piano', 'instrument:건반'],
    ],
  };
  for (const [label, icon, id] of quick[activeArea])
    items.push([
      label,
      icon,
      () => {
        dismiss();
        world.go(id);
      },
    ]);
  if (activeArea === 'plaza')
    for (const [icon, label, x, y] of travelStops)
      items.push([
        label,
        icon,
        () => {
          dismiss();
          world.walkTo(x, y);
          $('village').focus({ preventScroll: true });
        },
      ]);
  showActions(
    'travel',
    '장소 이동',
    'map-pin',
    items,
    activeArea === 'plaza'
      ? '<p class="modal-desc">실내는 바로 입장해요. 산책할 곳을 고르면 눈길을 따라 걸어가요. 이동 중 땅을 누르면 방향을 바꿀 수 있어요.</p>'
      : '',
  );
}
const isSnow = (id) => ['ski', 'bowling', 'reaction'].includes(id);
function coverFor(id) {
  return isSnow(id)
    ? snowThumbnail(id)
    : '<img alt="" src="' +
        esc(id === 'gifts' ? asset('art/party-crane-night.webp') : gamesById[id].image) +
        '">';
}
function showCafeGames() {
  show(
    'cafe-games',
    '마을 오락실',
    'gamepad-2',
    '<div class="town-cafe-games jy-arcade">' +
      GAMES4.map((g) => {
        const art = coverFor(g.id);
        return (
          '<button type="button" class="town-cafe-game" ' +
          'data-cafe-game' +
          '="' +
          g.id +
          '"><span class="jy-cover">' +
          art +
          '</span><strong>' +
          esc(g.name) +
          '</strong></button>'
        );
      }).join('') +
      '</div>',
  );
  for (const b of dialog.querySelectorAll('[data-cafe-game]'))
    b.onclick = () => gameInfo(b.dataset.cafeGame);
}
function showTownMenu() {
  const items = [
    ['화면과 소리', 'settings', settings],
    ['실시간 랭킹', 'trophy', () => showRanking()],
    [
      '캐릭터 꾸미기',
      'shirt',
      () => {
        dismiss();
        showProfile();
      },
      'edit-avatar',
    ],
    ['감정 표현', 'smile', showEmotions],
    ['말씀 수첩', 'book-open', showJournal],
    ['성탄 여권', 'badge-check', showPassport],
    [music.enabled() ? '음악 끄기' : '음악 켜기', 'music', toggleMusic],
  ];
  if (activeArea === 'plaza')
    items.push([
      '눈 던지기',
      'snowflake',
      () => {
        dismiss();
        gesture('눈송이 퐁!');
      },
    ]);
  if (activeArea === 'plaza')
    items.push([
      miniMap ? '미니맵 숨기기' : '미니맵 켜기',
      'map',
      () => {
        miniMap = !miniMap;
        save('town-mini-map', miniMap);
        world.setMini(miniMap);
        dismiss();
      },
    ]);
  if (food && !eatAt)
    items.push([
      food === 'potato' ? '군고구마 먹기' : '코코아 마시기',
      'coffee',
      () => {
        dismiss();
        eat();
      },
    ]);
  if (inChurch())
    items.push(['예배 좌석', 'armchair', showSeats], ['악기 연주', 'music-2', showInstruments]);
  items.unshift(['언약의 여정', 'compass', host() || soloPreview ? openJourney : visitJourney]);
  if (host() || localOnly())
    items.push([localOnly() ? '행사 진행 연습' : '진행자 메뉴', 'crown', showHost]);
  if (!localOnly()) items.push(['친구 초대', 'qr-code', showInvite]);
  items.push(
    ['이용 안내', 'circle-help', () => showHelp(true)],
    ['모임 선택', 'log-out', () => location.assign(location.href.split(/[?#]/)[0])],
  );
  showActions('menu', '메뉴', 'menu', items);
}
const chatLog = $('chat-log');
let followChat = true;
chatLog.addEventListener('scroll', () => {
  followChat = chatLog.scrollHeight - chatLog.clientHeight - chatLog.scrollTop < 24;
});
function fitChat() {
  if (currentModal !== 'chat' || !dialog.open) return;
  const viewport = window.visualViewport;
  const height = viewport?.height || innerHeight;
  const keyboard = height + 100 < innerHeight && viewport?.scale === 1;
  chatPanel.classList.toggle('typing', keyboard);
  dialog.style.setProperty('--chat-h', height + 'px');
  dialog.style.setProperty('--chat-top', (viewport?.offsetTop || 0) + 'px');
  if (followChat) chatLog.scrollTop = chatLog.scrollHeight;
}
window.addEventListener('resize', fitChat);
window.visualViewport?.addEventListener('resize', fitChat);
window.visualViewport?.addEventListener('scroll', fitChat);
function showChat() {
  show('chat', '마을 채팅', 'messages-square', '');
  $('dialog-body').append(chatPanel);
  followChat = true;
  fitChat();
  renderChat();
  $('chat-log').scrollTop = $('chat-log').scrollHeight;
  $('dialog-x').focus({ preventScroll: true });
}

function showPassport() {
  show(
    'passport',
    '나의 성탄 여권',
    'badge-check',
    '<p class="modal-desc" id="passport-progress"></p><div id="passport-stamps" class="passport-stamps"></div>',
  );
  renderPassport();
}
async function showProfile(first = false, eventName = '') {
  if (wardrobeOpen) return;
  screenVersion++;
  wardrobeOpen = true;
  try {
    const next = await openWardrobe({
      profile,
      first: first === true,
      eventName,
      onSave: connection ? (look) => send('profile', look) : undefined,
    });
    if (!next) return;
    profile = next;
    save('town-appearance', profile);
    if (connection) save('town-wardrobe-completed-v2', true);
    refreshProfile();
    if (first !== true) toast('새 모습으로 갈아입었어요.');
  } finally {
    wardrobeOpen = false;
    if (connection) onState(state);
  }
}
function showTree() {
  const selection = { type: 'star', color: paints[0][0] };
  let location = null,
    hanging = false;
  show('tree', '우리 마을 트리', 'tree-pine', treeStudio(state.ornaments.length, selection));
  treeEditor = createTreeEditor($('tree-placement'), {
    decorations: state.ornaments,
    selection,
    onPick(point, message) {
      location = point;
      $('tree-placement-hint').textContent = message;
      $('hang').disabled = hanging || !location;
    },
  });
  $('tree-done').onclick = dismiss;
  $('dialog-body')
    .querySelectorAll('[data-key]')
    .forEach(
      (b) =>
        (b.onclick = () => {
          selection[b.dataset.key] = b.dataset.value;
          $('dialog-body')
            .querySelectorAll('[data-key="' + b.dataset.key + '"]')
            .forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          treeEditor?.setSelection(selection);
        }),
    );
  $('hang').onclick = async () => {
    if (!location || hanging) return;
    hanging = true;
    const button = $('hang');
    button.disabled = true;
    const placed = { ...selection, ...location };
    if (await send('ornament', placed)) {
      location = null;
      if (button.isConnected) {
        treeEditor?.clear();
        $('tree-placement-hint').textContent = '장식을 달았어요. 다음 가지를 골라요!';
      }
      toast(labels[placed.type] + ' 장식을 선택한 가지에 달았어요.');
    } else if (button.isConnected) {
      button.disabled = false;
    }
    hanging = false;
    if (button.isConnected) button.disabled = !location;
  };
}
let journalVersion = '';
function showDaily() {
  show(
    'daily',
    '강단의 말씀',
    'book-open',
    '<div class="passage"><b>누가복음 2:11</b><p>' +
      esc(NATIVITY_TEXTS[4]) +
      '</p></div><p class="modal-note">' +
      esc(NATIVITY_LICENSE_NOTICE) +
      '</p><div class="modal-actions"><button class="btn gold" id="try-verse">말씀 수첩 펼치기</button></div>',
  );
  $('try-verse').onclick = showJournal;
}
const firstDiscovery = '첫 번째 성탄 말씀을 찾았어요! 마을 곳곳에 열두 장이 숨어 있어요.';
function showVerse(id, reading = false) {
  const v = notes.find((row) => row.id === id);
  if (!v) return;
  const { found } = journal();
  const complete = notes.every((n) => found[n.id]);
  show(
    'verse',
    v.ref,
    'scroll-text',
    '<article class="christmas-page"><blockquote>' +
      esc(v.text) +
      '</blockquote><small>' +
      esc(v.credit) +
      '</small></article><div class="modal-actions"><button class="btn subtle" id="book-index">수첩 보기</button>' +
      (reading
        ? '<button class="btn gold" id="read-next">' +
          (v.number === 12 ? '함께 읽기 마치기' : '다음 말씀') +
          '</button>'
        : complete
          ? '<button class="btn gold" id="read-next">열두 장 함께 읽기</button>'
          : '<button class="btn gold" id="continue-walk">산책 계속하기</button>') +
      '</div>',
  );
  $('book-index').onclick = showJournal;
  if ($('continue-walk')) $('continue-walk').onclick = dismiss;
  if ($('read-next'))
    $('read-next').onclick = () => {
      if (!reading) return showVerse(notes[0].id, true);
      if (v.number < 12) return showVerse(notes[v.number].id, true);
      show(
        'read-complete',
        '우리와 함께하시는 예수님',
        'book-open',
        '<img alt="아기 예수님이 태어나신 밤" src="' +
          asset('art/nativity-puzzle.webp') +
          '" class="town-exhibit"><p class="passage">오시겠다고 약속하신 예수님이 우리 가운데 오셨어요. 열두 장 중 가장 기억에 남는 말씀을 한 구절씩 나눠 볼까요?</p><div class="modal-actions"><button class="btn gold" id="reading-done">' +
          (inChurch() ? '예배당 둘러보기' : '예배당으로 가기') +
          '</button><button id="read-again" class="btn subtle">수첩 보기</button></div>',
      );
      $('read-again').onclick = showJournal;
      $('reading-done').onclick = () => {
        if (!inChurch()) return changeArea('church');
        dismiss();
      };
    };
}
function showJournal() {
  const { found, mine, count, caption } = journal();
  const chapter = (i) =>
    '<h3 class="chapter-label">' +
    notes[i].chapter +
    '<small>' +
    notes.slice(i, i + 6).filter((v) => found[v.id]).length +
    ' / 6</small></h3><div class="note-grid">' +
    notes
      .slice(i, i + 6)
      .map(
        (v) =>
          '<button type="button" class="note-row ' +
          (found[v.id] ? 'open' : '') +
          '" data-note="' +
          v.id +
          '"><span>' +
          String(v.number).padStart(2, '0') +
          '</span><div><b>' +
          esc(found[v.id] ? v.ref : v.location) +
          '</b><small>' +
          esc(
            found[v.id]
              ? (mine[v.id] ? '내가 찾음' : '함께 찾음') + ' · ' + v.location
              : { plaza: '마을', church: '교회', cafe: '카페' }[v.area] + ' · 힌트 보기',
          ) +
          '</small></div></button>',
      )
      .join('') +
    '</div>';
  show(
    'journal',
    '성탄 말씀 수첩',
    'book-open',
    '<p class="journal-progress">' +
      caption +
      '</p>' +
      (count === 12
        ? '<button class="btn gold" id="read-all">열두 장 함께 읽기</button>'
        : '<p class="modal-note">빨간 리본을 찾아보세요. 순서에 상관없이 한 장씩 펼쳐져요. 열두 장을 모으면 처음부터 이어 읽을 수 있어요.</p>') +
      chapter(0) +
      chapter(6),
  );
  if ($('read-all')) $('read-all').onclick = () => showVerse(notes[0].id, true);
  dialog.querySelectorAll('[data-note]').forEach(
    (b) =>
      (b.onclick = () => {
        const v = notes.find((v) => v.id === b.dataset.note);
        if (found[v.id]) return showVerse(v.id);
        const outside = v.area === 'plaza',
          here = v.area === activeArea;
        const hint = outside
          ? '눈길을 걸으며 반짝이는 빨간 리본을 찾아보세요.'
          : v.area === 'cafe'
            ? '카운터 오른쪽, 오락기 왼편의 작은 책장을 살펴보세요.'
            : {
                'chapel-window': '왼쪽 회랑의 색유리창 아래를 살펴보세요.',
                'chapel-pew': '오른쪽 뒷줄 장의자 끝을 살펴보세요.',
                'chapel-manger': '강단 왼쪽, 구유 전시 곁을 살펴보세요.',
              }[v.id];
        showActions(
          'hint',
          v.location,
          'map-pin',
          [
            ['이 쪽지 찾으러 가기', 'footprints', () => seekVerse(v)],
            ['수첩 보기', 'book-open', showJournal],
          ],
          '<p class="modal-desc">' + hint + '</p>',
        );
      }),
  );
}

function showHelp(credits = false) {
  const rows = [
    [
      'mouse-pointer-2',
      '마을을 걸어요',
      '왼쪽 원이나 방향키·WASD로 걷거나 땅을 눌러요. 화면을 밀면 카메라가 돌아가고 두 손가락이나 휠로 확대해요. 나침반은 시점을 초기화해요. 작은 지도를 눌러 큰 지도를 여세요. E 키로 가까운 곳을 살펴봐요.',
    ],
    [
      'church',
      '교회와 카페를 만나요',
      '마을의 트리를 꾸미고 교회와 카페에 들어가 보세요. 예배당에서는 자리에 앉거나 악기를 연주할 수 있어요.',
    ],
    [
      'flag',
      '마을 곳곳에서 경기해요',
      '언덕과 공방, 트리 옆 예물 더미에서 게임을 즐겨요. 아래 게임 버튼으로도 시작할 수 있어요. 진행자가 본경기를 열면 참가자 화면에 경기가 열려요.',
    ],
    [
      'scroll-text',
      '빨간 리본 쪽지를 찾아요',
      '마을 8장, 교회 3장, 카페 1장. 함께 모은 열두 장에 담긴 말씀을 읽고 나눠 보세요.',
    ],
  ];

  show(
    'help',
    '마을 이용 안내',
    'circle-help',
    '<ul class="help-list">' +
      rows
        .map(([i, t, d]) => '<li>' + icon(i) + '<div><b>' + t + '</b><p>' + d + '</p></div></li>')
        .join('') +
      '</ul>' +
      (credits
        ? '<p class="modal-note">아이콘은 <a href="https://github.com/lucide-icons/lucide" target="_blank" rel="noopener">Lucide</a>, 초대 코드는 <a href="https://github.com/davidshimjs/qrcodejs" target="_blank" rel="noopener">QRCode.js</a>, 한글 글꼴은 <a href="https://github.com/orioncactus/pretendard" target="_blank" rel="noopener">Pretendard</a>를 사용합니다. 크레인 물리는 <a href="https://github.com/pmndrs/cannon-es" target="_blank" rel="noopener">cannon-es</a> (MIT)입니다. <a href="' +
          asset('vendor/cannon-es.LICENSE') +
          '" target="_blank">라이선스 보기</a> · <a href="' +
          asset('assets/THREE-LICENSE.txt') +
          '" target="_blank">Three.js</a> · <button id="open-licenses" type="button">오픈소스 고지</button></p>'
        : ''),
  );
}
document.addEventListener('click', (event) => {
  if (event.target.id === 'open-licenses') {
    if (window.townLicenses)
      show(
        'licenses',
        '오픈소스 고지',
        'book-open',
        '<pre style="white-space:pre-wrap;overflow-wrap:anywhere">' +
          esc(window.townLicenses) +
          '</pre>',
      );
    else window.open('assets/LICENSES.txt', '_blank', 'noopener');
  }
});
function inviteContents(large = false) {
  if (localOnly()) return '';
  if (state.closed) return '<p class="modal-note">모임을 마감했어요. 새로 입장할 수 없어요.</p>';
  return (
    '<section class="event-qr-card' +
    (large ? ' event-qr-large' : '') +
    '"><div class="event-qr-heading"><span class="event-kicker">행사 초대</span><strong>' +
    esc(eventName()) +
    '</strong></div><div class="event-qr-image" aria-label="행사방 입장 QR 코드"></div><p class="event-code">방 코드 <b>' +
    esc(room) +
    '</b></p><p class="event-qr-note">휴대폰 카메라로 QR을 비추면 이 모임에 입장해요.</p><select class="form-select event-addresses" aria-label="공유 네트워크 주소" hidden></select><label class="event-invite-field">초대 링크<input class="field-input event-url" readonly></label><button type="button" class="btn subtle event-copy">초대 링크 복사</button></section>'
  );
}
async function mountInvite(card, large = false) {
  if (!card || localOnly()) return;
  if (connection?.mode === 'peer') {
    const warning = document.createElement('p');
    warning.dataset.inviteWarning = '';
    warning.className = 'event-qr-note';
    warning.setAttribute('role', 'status');
    card.querySelector('.event-qr-image').before(warning);
  }
  const inviteAddress = new URL(location.href);
  if (['firebase', 'peer'].includes(connection.mode))
    inviteAddress.searchParams.set('via', connection.mode);
  invitePromise ??= inviteTargets(room, inviteAddress.href, async () => {
    const res = await fetch('./api/lan', { cache: 'no-store' });
    if (!res.ok) throw Error();
    return (await res.json()).origins || [];
  });
  const targets = await invitePromise;
  if (!card.isConnected) return;
  const select = card.querySelector('select'),
    input = card.querySelector('input'),
    qr = card.querySelector('.event-qr-image'),
    note = card.querySelector('.event-qr-note:not([data-invite-warning])');
  if (status === 'local')
    note.textContent = '기기 연습 중이에요. 다른 휴대폰과 함께하려면 마을 서버를 실행하세요.';
  else if (!targets.reachable)
    note.textContent =
      '현재 주소는 이 컴퓨터에서 열려요. 같은 Wi-Fi에서 접속 가능한 서버 주소로 열어 주세요.';
  else if (targets.lan) note.textContent = '같은 Wi-Fi에 연결한 휴대폰 카메라로 QR을 비추세요.';
  else if (connection?.mode === 'peer')
    note.textContent = host()
      ? '행사 중 진행자 탭을 닫거나 새로고침하지 마세요. 모임과 기록이 사라져요.'
      : '진행자가 화면을 열어 둔 동안만 입장할 수 있어요.';
  for (const url of targets.urls) {
    const opt = document.createElement('option');
    opt.value = url;
    opt.textContent = new URL(url).host;
    select.append(opt);
  }
  select.hidden = targets.urls.length < 2;
  select.selectedIndex = Math.min(inviteChoice, targets.urls.length - 1);
  function display() {
    inviteChoice = select.selectedIndex;
    input.value = select.value;
    qr.replaceChildren();
    if (!targets.reachable) {
      card.querySelector('.event-copy').disabled = true;
      return;
    }
    if (!window.QRCode || !targets.reachable || status === 'local') return;
    try {
      renderInviteQR(qr, select.value, large ? 416 : 288);
    } catch {
      qr.textContent = '아래 초대 링크를 사용하세요.';
    }
  }
  select.onchange = display;
  display();
  if (large && targets.reachable && status !== 'local' && window.QRCode) {
    const expand = document.createElement('button');
    expand.dataset.expand = '';
    expand.type = 'button';
    expand.className = 'btn gold';
    expand.textContent = 'QR 크게 띄우기';
    qr.after(expand);
    expand.onclick = () => projectInvite(input.value);
  }
  const copy = card.querySelector('.event-copy');
  let copyTimer;
  copy.setAttribute('aria-live', 'polite');
  copy.onclick = async () => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(input.value);
      copied = true;
    } catch {
      input.select();
      try {
        copied = document.execCommand('copy');
      } catch {}
    }
    clearTimeout(copyTimer);
    copy.textContent = copied ? '복사했어요!' : '링크를 길게 누르세요';
    copyTimer = setTimeout(() => (copy.textContent = '초대 링크 복사'), 3000);
  };
  if (connection?.mode === 'peer') connectionUI();
}
function updateInvitation() {
  const node = document.querySelector('.event-projector .event-guests');
  if (!node) return;
  const all = state.connections || state.players.map((p) => ({ ...p, count: 1 }));
  const visitors = all.filter((p) => p.id !== state.hostId);
  const total = visitors.filter((p) => p.count).length;
  const markup =
    '<h3>진행자 1명 · 참가자 ' +
    total +
    '명</h3><ul>' +
    visitors
      .map(
        (p) =>
          '<li class="' +
          (!p.count ? 'offline' : '') +
          '">' +
          esc(p.name) +
          (p.count > 1
            ? ' <small>중복 접속 ' + p.count + '</small>'
            : !p.count
              ? ' <small>재연결 중</small>'
              : '') +
          '</li>',
      )
      .join('') +
    '</ul>';
  if (node.dataset.version !== markup) {
    node.innerHTML = markup;
    node.dataset.version = markup;
  }
}
let screenLock,
  requestingLock = false;
async function maintainScreen() {
  if (
    !host() ||
    soloPreview ||
    !isSecureContext ||
    document.hidden ||
    state.closed ||
    !navigator.wakeLock
  ) {
    screenLock?.release().catch(() => {});
    return;
  }
  if (requestingLock || (screenLock && !screenLock.released)) return;
  requestingLock = true;
  try {
    const lock = await navigator.wakeLock.request('screen');
    screenLock = lock;
    lock.addEventListener(
      'release',
      () => {
        if (screenLock === lock) screenLock = null;
      },
      { once: true },
    );
    if (document.hidden || state.closed) await lock.release();
  } catch {
  } finally {
    requestingLock = false;
  }
}
document.addEventListener('visibilitychange', maintainScreen);
window.addEventListener('pageshow', maintainScreen);
window.addEventListener('pagehide', () => screenLock?.release().catch(() => {}));
function projectInvite(url) {
  const sheet = document.createElement('dialog');
  sheet.className = 'event-projector';
  sheet.setAttribute('aria-labelledby', 'event-projector-title');
  sheet.innerHTML =
    '<div class="event-projector-body"><h2 id="event-projector-title">' +
    esc(eventName()) +
    '</h2><p>휴대폰 카메라로 방에 입장하세요</p><p data-invite-warning hidden role="status"></p><div class="event-qr-image" aria-label="참가자 입장 QR 코드"></div><p>' +
    esc(room) +
    ' · <span data-live-count></span>명 접속</p><button type="button">진행 화면으로</button></div><aside class="event-guests"></aside>';
  sheet.querySelector('[data-live-count]').textContent = state.players.length;
  document.body.append(sheet);
  sheet.showModal();
  updateInvitation();
  maintainScreen();
  const box = sheet.querySelector('.event-qr-image');
  try {
    renderInviteQR(box, url, 800);
  } catch {
    box.textContent = url;
  }
  sheet.querySelector('button').onclick = () => sheet.close();
  sheet.addEventListener(
    'close',
    () => {
      sheet.remove();
      resizeHostMenu();
    },
    { once: true },
  );
}
function showInvite() {
  if (localOnly()) return showPreviewInfo();
  show('invite', '친구 초대', 'user-round-plus', inviteContents());
  mountInvite(dialog.querySelector('.event-qr-card'));
}
function avatarHTML(p) {
  return (
    '<span class="portrait"><canvas data-portrait="' +
    esc(p.id) +
    '" width="60" height="60"></canvas></span>'
  );
}
const ignored = new Set();
function peopleRows() {
  $('roster').innerHTML = state.players
    .map(
      (p) =>
        '<li>' +
        avatarHTML(p) +
        '<b>' +
        esc(p.name) +
        (p.id === getId() ? ' · 나' : '') +
        ' · ' +
        esc(AREAS[p.area] || AREAS.plaza) +
        '</b>' +
        (p.id === state.hostId && !localOnly() ? '<span class="row-end">진행자</span>' : '') +
        (p.id === getId()
          ? ''
          : '<button type="button" class="btn subtle" data-mute="' +
            esc(p.id) +
            '">' +
            (ignored.has(p.id) ? '다시 보기' : '대화 숨김') +
            '</button>') +
        '</li>',
    )
    .join('');
  for (const b of $('roster').querySelectorAll('[data-mute]'))
    b.onclick = () => {
      const id = b.dataset.mute;
      if (ignored.has(id)) ignored.delete(id);
      else ignored.add(id);
      chatVersion = '';
      renderChat();
      peopleRows();
    };
  $('roster')
    .querySelectorAll('canvas')
    .forEach((c) =>
      drawPortrait(
        c,
        state.players.find((p) => p.id === c.dataset.portrait),
      ),
    );
}
function showPeople() {
  show(
    'people',
    localOnly() ? '나의 캐릭터' : '광장에 모인 친구들',
    'users',
    '<p class="modal-desc">' +
      (localOnly() ? '혼자 둘러보는 마을이에요.' : esc(room) + ' · 참가자 목록') +
      '</p><ul class="roster" id="roster"></ul>',
  );
  peopleRows();
}
let rankFilter = 'total';
const gameOptions = RANKED_GAMES.map(
  (g) => '<option value="' + g.id + '">' + esc(g.title) + '</option>',
).join('');
function scoreRows(filter, limit = Infinity) {
  const official = filter.startsWith('official');
  const game = official ? filter.split('-')[1] || 'total' : filter;
  const total = game === 'total' || filter === 'ceremony';
  const pool =
    filter === 'ceremony'
      ? state.finalResults?.scores || []
      : official
        ? state.officialScores || []
        : state.scores;
  const rows = standings(pool, total ? 'total' : game).slice(0, limit);
  if (official && !rows.length) return '<p class="rank-wait">공식 경기 기록이 없습니다</p>';
  if (!rows.length) {
    const message = total
      ? '기록 도전을 마치면 나의 최고 점수가 이곳에 올라와요.'
      : (gamesById[filter]?.title || '이 종목') + ' 첫 기록의 주인공이 되어 보세요.';
    return '<p class="rank-wait">' + esc(message) + '</p>';
  }
  return (
    '<ol class="score-lines">' +
    rows
      .map((row) => {
        const mine = row.id === getId();
        return (
          '<li class="' +
          (mine ? 'own-row' : '') +
          '"><span class="rank-digit ' +
          (row.rank === 1 ? 'gold-place' : '') +
          '">' +
          row.rank +
          '위</span><span class="score-name">' +
          esc(row.name) +
          (mine ? ' · 나' : '') +
          '</span><strong>' +
          formatRecord(row.points, game) +
          (row.seconds == null ? '' : '<span class="score-time">' + row.seconds + '초</span>') +
          '</strong></li>'
        );
      })
      .join('') +
    '</ol>'
  );
}
function renderPassport() {
  if (!$('passport-stamps')) return;
  const entry = state.scores.find((p) => p.id === getId());
  const completed = RANKED_GAMES.filter((g) => entry?.games?.[g.id]).length;
  $('passport-progress').textContent =
    completed +
    ' / ' +
    RANKED_GAMES.length +
    '종목 도전 · ' +
    (entry?.total || 0) +
    ' / ' +
    (RANKED_GAMES.length * 100).toLocaleString('ko-KR') +
    '점';
  $('passport-stamps').innerHTML = GAMES.map((g) => {
    const best = entry?.games?.[g.id];
    const medal = !best
      ? ''
      : best.score >= 90
        ? 'gold'
        : best.score >= 75
          ? 'silver'
          : best.score >= 50
            ? 'bronze'
            : 'started';
    return (
      '<button class="passport-stamp ' +
      medal +
      '" data-passport="' +
      g.id +
      '" aria-label="' +
      esc(g.title) +
      ' ' +
      (best ? formatRecord(recordPoints(best, g.id), g.id) + ', 다시 도전' : '첫 도전') +
      '">' +
      '<span class="stamp-art"><img src="' +
      esc(g.image) +
      '" alt=""></span><b>' +
      esc(g.title) +
      '</b><span>' +
      (best
        ? formatRecord(recordPoints(best, g.id), g.id) +
          ' · ' +
          (ARCADE_SCORE_TARGETS[g.id] ? '숙련 ' + best.score + '/100' : best.seconds + '초')
        : '첫 도전 하기') +
      '</span></button>'
    );
  }).join('');
  $('passport-stamps').onclick = (e) => {
    const button = e.target.closest('[data-passport]');
    if (button) gameInfo(button.dataset.passport);
  };
}
function rankRows() {
  $('rank-body').innerHTML = scoreRows(rankFilter);
  $('rank-description').textContent = rankFilter.startsWith('official')
    ? '오늘의 공식 경기 · 라운드당 1회 제출 · 같은 종목은 공식 최고 기록만 시상에 반영해요.'
    : rankFilter === 'ceremony'
      ? '진행자가 시상할 때 저장한 순위예요. 이후 도전 기록은 실시간 종합 순위에 계속 반영돼요.'
      : rankFilter === 'total'
        ? RANKED_GAMES.length +
          '종목 숙련점의 합계 · 최대 ' +
          (RANKED_GAMES.length * 100).toLocaleString('ko-KR') +
          '점. 누구나 언제든 재도전할 수 있어요. 총점이 같으면 공동 순위예요.'
        : '종목별 최고 점수 → 같은 점수면 더 짧은 기록순. 둘 다 같으면 공동 순위예요.' +
          (ARCADE_SCORE_TARGETS[rankFilter]
            ? ' ' +
              formatRecord(ARCADE_SCORE_TARGETS[rankFilter], rankFilter) +
              '부터 종합 숙련점 100점이며, 이후에도 종목 기록은 계속 경신할 수 있어요.'
            : '');
}
function showRanking(filter = 'total') {
  rankFilter =
    gamesById[filter] || filter === 'ceremony' || filter === 'official' ? filter : 'total';
  show(
    'ranking',
    '광장 순위 게시판',
    'trophy',
    '<label class="modal-field" for="rank-filter">' +
      (localOnly() ? '나의 기록 · 이 브라우저에 저장' : '전체 참가자 순위') +
      '</label><select id="rank-filter" class="form-select"><option value="total">개인 · 마을 최고 기록</option>' +
      gameOptions +
      '<option value="official">오늘의 공식 경기 순위</option>' +
      RANKED_GAMES.map(
        (g) => '<option value="official-' + g.id + '">공식 · ' + esc(g.title) + '</option>',
      ).join('') +
      (state.finalResults || filter === 'ceremony'
        ? '<option value="ceremony">행사 시상 당시 순위</option>'
        : '') +
      '</select><p class="modal-note" id="rank-description"></p><div id="rank-body"></div>',
  );
  $('rank-filter').value = rankFilter;
  $('rank-filter').onchange = (e) => {
    rankFilter = e.target.value;
    rankRows();
  };
  rankRows();
}
import { minimumSeconds, roundPhase, needsConfirmation } from './round-policy.js';
function guardedEnd(action, run) {
  const r = state.round;
  if (!needsConfirmation(r, roomNow())) return run({});
  const ask = (again = false) =>
    showActions(
      'round-check',
      again ? '정말 경기를 마칠까요?' : '제출 기록 확인',
      'flag',
      [
        ['취소 · 경기 계속', 'arrow-left', showHost],
        [
          again ? action + ' 확정' : '미제출 기록 없이 계속',
          'flag',
          () => (again ? run({ confirmRound: r.id }) : ask(true)),
        ],
      ],
      '<p class="modal-desc">' +
        r.members.length +
        '명 중 ' +
        r.finished.length +
        '명 제출 완료 · 미제출 ' +
        (r.members.length - r.finished.length) +
        '명</p><p>이미 제출한 기록은 남아요. 지금 끝내면 미제출 기록은 취소돼요. 모두 제출할 때까지 기다리려면 취소를 누르세요.</p>',
    );
  ask();
}
const hostRoundDraft = { gameId: GAMES[0].id, durationSeconds: 90, area: 'church' };
function roundClockText(round) {
  if (!round?.endsAt) return '';
  const now = roomNow();
  if (round.startsAt > now) return '시작까지 ' + Math.ceil((round.startsAt - now) / 1000) + '초';
  const seconds = Math.max(0, Math.ceil((round.endsAt - now) / 1000));
  if (!seconds)
    return roundPhase(round, now) === 'settle'
      ? '입력 마감 · 마지막 동작과 제출 처리 중'
      : '공식 제출 마감';
  return '남은 시간 ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
function areaCounts() {
  return Object.entries(AREAS)
    .map(([k, v]) => v + ' ' + state.players.filter((p) => (p.area || 'plaza') === k).length + '명')
    .join(' · ');
}
function visitJourney() {
  if (
    partyBridge?.isOpen() &&
    gameSession &&
    !confirm('지금 경기를 나가면 진행 중인 기록은 저장되지 않아요. 여정에 참여할까요?')
  )
    return;
  dismiss();
  dismissHint();
  if (partyBridge?.isOpen()) return openJourney();
  if (activeArea !== 'plaza') return changeArea('plaza', 'journey');
  world.go('journey', false);
}
$('journey-invite').onclick = visitJourney;
// A modal makes the village and its controls inert. Keep the call inside the top dialog.
const journeyCall = document.createElement('button');
journeyCall.type = 'button';
journeyCall.className = 'journey-call';
journeyCall.textContent = '언약의 여정 참여하기 ›';
journeyCall.onclick = visitJourney;
function updateCall() {
  const target = Array.from(document.querySelectorAll('dialog[open]')).at(-1);
  if (!target || target.classList.contains('jy') || inJourney || $('journey-invite').hidden) {
    if (journeyCall.parentNode) journeyCall.remove();
  } else if (journeyCall.parentNode !== target) target.append(journeyCall);
}
new MutationObserver((records) => {
  if (
    !$('journey-invite').hidden &&
    records.some(
      (r) =>
        r.type === 'attributes' ||
        r.target === document.body ||
        r.target === journeyCall.parentNode,
    )
  )
    updateCall();
}).observe(document.body, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['open'],
});
function openJourney() {
  if (!partyBridge || (!host() && !soloPreview && !partyBridge.isOpen()))
    return toast('진행자가 여정관을 열면 입장할 수 있어요.');
  if (state.round) return toast('먼저 진행 중인 본경기를 마쳐 주세요.');
  partyBridge?.open();
}
function showHost() {
  if (!host() && !localOnly()) return showPeople();
  const r = state.round;
  const online = !localOnly();
  const refresh = currentModal === 'host' && dialog.open;
  const offset = refresh ? dialog.scrollTop : 0;
  const roster = online
    ? '<p id="area-counts" class="modal-note">' + esc(areaCounts()) + '</p>'
    : '<p class="modal-desc">이 기기에서 행사 진행을 연습해 보세요.</p>';
  const travel = online
    ? '<section><h3>' +
      icon('map-pin') +
      '다 함께 이동</h3>' +
      '<select class="form-select" id="host-destination" aria-label="이동할 장소">' +
      Object.entries(AREAS)
        .map(([id, label]) => '<option value="' + id + '">' + esc(label) + '</option>')
        .join('') +
      '</select><button class="btn subtle" id="host-travel">모두 이동시키기</button>' +
      '<p class="modal-note" role="status">' +
      (r ? '지금 이동하면 경기가 끝나요.' : '예배당에는 한 번에 30명까지 들어갈 수 있어요.') +
      '</p></section>'
    : '';
  const round = r
    ? '<section><h3>' +
      icon('gamepad-2') +
      esc(gamesById[r.gameId]?.title || '본경기') +
      '</h3><p id="host-round-clock">' +
      esc(roundClockText(r)) +
      '</p><p>' +
      r.finished.length +
      ' / ' +
      r.members.length +
      '명 기록 제출</p>' +
      (r.members.includes(getId()) &&
      !r.finished.includes(getId()) &&
      (!r.endsAt || roomNow() < r.endsAt)
        ? '<button class="btn gold" id="enter-round">진행자도 참가</button>'
        : '') +
      '<button class="btn subtle" id="end-round">경기 마치기</button></section>'
    : '<section><h3>' +
      icon('gamepad-2') +
      '미니게임 시작</h3>' +
      '<div class="host-game-setup"><label>종목<select id="game-pick" class="form-select">' +
      gameOptions +
      '</select></label><label>제한 시간 · 초<input class="form-select" type="number" inputmode="numeric" id="game-limit" min="15" max="300" step="1" value="' +
      hostRoundDraft.durationSeconds +
      '" /></label></div>' +
      '<button class="btn gold" id="begin-round">' +
      (online ? '참가자 모두 시작' : '이 기기에서 시작') +
      '</button><p class="modal-note" id="limit-info"></p></section>';
  const actions = online
    ? '<button class="btn subtle" id="chat-pause">' +
      icon('messages-square') +
      (state.chatPaused ? '채팅 재개' : '채팅 잠시 멈춤') +
      '</button><button class="btn subtle" id="event-end">' +
      icon('lock') +
      (state.closed ? '마감한 모임' : '모임 마감') +
      '</button>'
    : '';
  show(
    'host',
    online ? '진행자 메뉴' : '행사 진행 연습',
    'crown',
    (online ? inviteContents(true) : '') +
      roster +
      (partyBridge
        ? '<button class="btn gold jy-open" id="host-party">' +
          icon('compass') +
          '언약의 여정 · ' +
          (soloPreview ? '혼자 연습' : '여정관 열기') +
          '</button>'
        : '') +
      '<div class="town-host-controls">' +
      round +
      travel +
      '</div>' +
      '<div class="town-modal-grid host-admin">' +
      (!r && state.officialScores?.length && !state.closed
        ? '<button class="btn gold" id="award">' + icon('trophy') + '최종 순위 발표</button>'
        : '') +
      '<button class="btn subtle" id="host-notes">' +
      icon('book-open') +
      '말씀 수첩</button>' +
      '<button class="btn subtle" id="host-event-desk">' +
      icon('clock') +
      '60분 진행표</button>' +
      actions +
      '</div>' +
      (online
        ? ''
        : '<p class="modal-note">다른 휴대폰을 초대하려면 온라인 행사방에서 진행하세요.</p>'),
  );
  if ($('host-party')) $('host-party').onclick = openJourney;
  if (online) {
    $('chat-pause').onclick = () => send('pauseChat', { paused: !state.chatPaused });
    $('event-end').disabled = !!state.closed;
    $('event-end').onclick = () =>
      showActions(
        'closing',
        '모임 마감',
        'lock',
        [
          [
            '마감하기',
            'lock',
            async () => {
              guardedEnd('모임 마감', async (payload) => {
                if (await send('closeEvent', payload)) showHost();
              });
            },
          ],
          ['돌아가기', 'arrow-left', showHost],
        ],
        connection?.mode === 'peer'
          ? '<p class="modal-desc">새 참가와 점수 제출을 마감해요. 진행자 탭을 닫기 전까지 순위를 볼 수 있어요.</p>'
          : '<p class="modal-desc">새 참가와 점수 제출을 마감해요. 기존 기록은 남아요.</p>',
      );
    if (state.closed) {
      for (const field of dialog.querySelectorAll(
        '.town-host-controls :is(button,select,input),#chat-pause',
      ))
        field.disabled = true;
    }
  }
  $('host-notes').onclick = showJournal;
  $('host-event-desk').onclick = showEventDesk;

  if (online) {
    const card = dialog.querySelector('.event-qr-card');
    if (card) {
      card.querySelector('.event-kicker').innerHTML =
        '초대 QR · <b data-live-count>' + state.players.length + '</b>명 접속';
    }
    mountInvite(card, true).then(() => {
      if (refresh && card?.isConnected) dialog.scrollTop = offset;
    });
  }
  if (refresh) dialog.scrollTop = offset;
  if ($('award'))
    $('award').onclick = async () => {
      if (await send('publishResults')) showRanking('ceremony');
    };
  const destination = $('host-destination');
  if (destination) {
    destination.value = hostRoundDraft.area;
    destination.onchange = () => (hostRoundDraft.area = destination.value);
    $('host-travel').onclick = async (event) => {
      const button = event.currentTarget;
      if (destination.value === 'church' && state.players.length > CHURCH_CAPACITY) {
        button.nextElementSibling.textContent =
          '정원을 초과했어요. 예배당에는 진행자 포함 30명까지 입장할 수 있어요.';
        return;
      }
      const target = destination.value;
      guardedEnd('경기 종료하고 이동', async (payload) => {
        button.disabled = true;
        if (await send('hostTravel', { area: target, ...payload })) {
          if (!hostDocked()) dismiss();
          toast('다 함께 ' + AREAS[target] + '으로 이동해요.');
        }
        button.disabled = false;
      });
    };
  }
  const gamePick = $('game-pick');
  if (gamePick) {
    gamePick.value = hostRoundDraft.gameId;
    const validate = () => {
      hostRoundDraft.gameId = gamePick.value;
      const min = minimumSeconds(gamePick.value);
      $('game-limit').min = String(min);
      $('limit-info').textContent =
        '준비 4초 후 공식 제한 ' +
        min +
        '~300초 · ' +
        { gifts: '집게 조작 60초', tower: '탑 쌓기 75초', starlight: '발사 1회' }[gamePick.value] +
        ' · 마감 후 마지막 동작과 제출 15초';
    };
    gamePick.onchange = validate;
    validate();
    $('game-limit').onchange = (event) => {
      if (event.target.checkValidity()) hostRoundDraft.durationSeconds = Number(event.target.value);
    };
    $('begin-round').onclick = async (event) => {
      const limit = $('game-limit');
      if (!limit.value || !limit.reportValidity()) return;
      const button = event.currentTarget;
      button.disabled = true;
      hostRoundDraft.durationSeconds = Number(limit.value);
      if (
        !(await send('start', {
          gameId: gamePick.value,
          durationSeconds: hostRoundDraft.durationSeconds,
        }))
      )
        button.disabled = false;
    };
  }
  if ($('end-round'))
    $('end-round').onclick = async () => {
      guardedEnd('경기 종료', async (payload) => {
        if (await send('end', payload)) {
          showHost();
          toast('이번 경기를 마쳤어요.');
        }
      });
    };
  if ($('enter-round')) $('enter-round').onclick = () => play(r.gameId, 'official');
}
setInterval(() => {
  const clock = $('host-round-clock');
  if (clock && state.round) {
    clock.textContent = roundClockText(state.round);
    if ($('enter-round') && state.round.endsAt && roomNow() >= state.round.endsAt)
      $('enter-round').disabled = true;
  }
}, 250);

let playPending = false;
async function play(id, mode = 'challenge') {
  const game = GAMES4.find((g) => g.id === id);
  if (!game || inJourney || (mode === 'official' && isSnow(id))) return;
  world.resetInput?.();
  journey = null;
  world.cancel();
  if (playPending && mode !== 'official') return;
  if (photoMode) photo(false);
  const round = mode === 'official' ? state.round : null;
  if (
    mode === 'official' &&
    (!round ||
      round.gameId !== id ||
      (round.endsAt && round.endsAt <= roomNow()) ||
      !round.members.includes(getId()) ||
      round.finished.includes(getId()))
  )
    return toast('참여할 수 있는 본경기를 확인해 주세요.');
  const attemptId = mode === 'challenge' && !isSnow(id) ? makeKey() : null;
  const scoreKey = deviceKey(profile.name, game);
  dismiss();
  if (gameSession) {
    gameSession.controller?.close();
    gameSession = null;
  }
  const session = { roundId: round?.id, mode, id, attemptId };
  gameSession = session;
  pauseMusic();
  const started = (isSnow(id) ? openSnowGame : openGame)({
    manualStart: mode !== 'official',
    onStart: async () => {
      if (!attemptId) return true;
      playPending = true;
      try {
        return (await send('startAttempt', { gameId: id, attemptId })) && gameSession === session;
      } finally {
        playPending = false;
      }
    },
    id,
    mode,
    musicEnabled: music.enabled(),
    profile: {
      ...profile,
      id: getId(),
      record: state.scores.find((p) => p.id === getId())?.games?.[id],
      friendMarks:
        id === 'starlight'
          ? (round ? state.officialScores : state.scores)
              ?.filter((p) => p.id !== getId() && state.players.some((other) => other.id === p.id))
              .map((p) => p.games?.starlight?.rawScore)
              .filter(Number.isFinite)
              .sort((a, b) => b - a)
              .slice(0, 2)
          : undefined,
    },
    round,
    now: roomNow,
    players: state.players,
    onMove: (p) => {
      if (mode === 'official') send('gameMove', { ...p, id, roundId: round.id }, true);
    },
    onFinish: async (result) => {
      if (mode === 'practice') return { ok: true };
      if (isSnow(id)) {
        const last = read(scoreKey, null);
        const next = deviceScore(game, last, result);
        if (next !== last) {
          try {
            localStorage.setItem(scoreKey, JSON.stringify(next));
          } catch {
            return { ok: false, label: '이 기기에 저장할 수 없어요' };
          }
        }
        return { ok: true, label: (next !== last ? '새 기록!  ' : '') + deviceLabel(game, next) };
      }
      const previous = state.scores.find((p) => p.id === getId())?.games?.[id];
      const improved = isBetterRecord(result, previous, id);
      const payload = {
        ...result,
        gameId: id,
        ...(mode === 'challenge' ? { attemptId } : { roundId: round.id }),
      };
      let ok = await send(mode === 'challenge' ? 'finishAttempt' : 'finish', payload, !!round);
      for (const ms of [700, 1700, 3000]) {
        if (
          ok ||
          !round ||
          state.round?.id !== round.id ||
          roundPhase(round, roomNow()) === 'closed'
        )
          break;
        await new Promise((resolve) => setTimeout(resolve, ms));
        if (state.round?.id !== round.id) break;
        ok = await send('finish', payload, true);
      }
      if (ok)
        toast(
          improved
            ? '나의 최고 기록을 갱신했어요!'
            : '도전 완료! 기존 최고 기록은 그대로 유지돼요.',
        );
      return {
        ok,
        improved,
        bestScore: improved ? recordPoints(result, id) : recordPoints(previous, id),
        error: ok ? '' : '연결을 확인하고 기록 저장을 다시 눌러 주세요.',
      };
    },
    onRetry: mode !== 'official' ? (next = mode) => play(id, next) : undefined,
    onClose: () => {
      if (gameSession === session) gameSession = null;
      world?.resetInput?.();
      pauseMusic();
      invalidateLaunch();
    },
  });
  session.controller = started;
}
function gameInfo(id) {
  const game = GAMES4.find((g) => g.id === id);
  if (!game || gameSession || inJourney) return;
  world.cancel();
  const best = state.scores.find((p) => p.id === getId())?.games?.[id];
  const mark = isSnow(id)
    ? deviceLabel(game, read(deviceKey(profile.name, game), null))
    : best
      ? '내 최고 · ' + formatRecord(recordPoints(best, id), id)
      : '';
  show(
    'game-info',
    game.name,
    'gamepad-2',
    '<div class="arcade-cover">' +
      coverFor(id) +
      '</div><p class="arcade-tip">' +
      townTips[id] +
      '</p>' +
      (mark ? '<p class="arcade-best">' + esc(mark) + '</p>' : '') +
      '<div class="modal-actions arcade-modes"><button class="btn subtle" id="practice">연습</button><button class="btn gold" id="challenge">도전</button></div>',
  );
  $('practice').onclick = () => play(id, 'practice');
  $('challenge').onclick = () => play(id, 'challenge');
}
function clockTime(time) {
  return new Intl.DateTimeFormat('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(time);
}
function renderChat() {
  const last = state.chat.at(-1),
    version = (last?.id || '') + '|' + profile.name + '|' + getId();
  if (chatVersion === version) return;
  chatVersion = version;
  const log = $('chat-log'),
    atBottom =
      log.scrollHeight - log.scrollTop - log.clientHeight < 36 || last?.playerId === getId();
  const row = (avatar, who, stamp, text, extra = '', guide = false) =>
    '<div class="chat-row ' +
    extra +
    '">' +
    avatar +
    '<div><div class="chat-who"><b>' +
    esc(who) +
    '</b>' +
    (guide ? '<span class="system-chip">안내</span>' : '') +
    '<time>' +
    esc(clockTime(stamp)) +
    '</time></div><p>' +
    esc(text) +
    '</p></div></div>';
  let html =
    '<div class="chat-date">오늘의 광장</div>' +
    row(
      '<span class="chat-avatar">' + icon('sparkles') + '</span>',
      '마을지기',
      entered,
      localOnly()
        ? '혼자 둘러보기에 오신 걸 환영해요! 캐릭터를 꾸미고 예배당과 게임을 즐겨 보세요. 기록은 이 브라우저에 남아요.'
        : '행복한제자교회 마당에 오신 걸 환영해요! 친구들과 반갑게 인사해요.',
      '',
      true,
    );
  html += row(
    '<span class="chat-avatar tree-avatar">' + icon('tree-pine') + '</span>',
    '트리 안내',
    entered,
    '광장의 트리를 눌러 나만의 장식을 달아 보세요.',
    '',
    true,
  );
  const participants = Object.fromEntries(state.players.map((p) => [p.id, p]));
  html += state.chat
    .filter((m) => !ignored.has(m.playerId))
    .map((m) =>
      row(
        '<span class="chat-avatar"><canvas width="58" height="58" data-sender="' +
          esc(m.playerId) +
          '"></canvas></span>',
        (m.area ? (AREAS[m.area] || '마을') + ' · ' : '') +
          (m.playerId === state.hostId ? (m.name === '진행자' ? '공지 · ' : '진행자 · ') : '') +
          m.name +
          (m.playerId === getId() ? ' · 나' : ''),
        m.time,
        m.text,
        m.playerId === getId() ? 'message-mine' : '',
      ),
    )
    .join('');
  log.innerHTML = html;
  log
    .querySelectorAll('canvas')
    .forEach((c) => drawPortrait(c, participants[c.dataset.sender] || {}));
  icons();
  if (atBottom) log.scrollTop = log.scrollHeight;
}
let memberSignature = '',
  hostSignature = '',
  rankSignature = '';
let naming = false;
async function avoidDuplicateName(me) {
  if (!me || naming || wardrobeOpen || !connection || state.closed || me.name !== profile.name)
    return;
  const name = roomName(me, state.players);
  if (name === me.name) return;
  naming = true;
  const original = profile;
  try {
    if ((await send('profile', { ...original, name }, true)) && original === profile) {
      profile = { ...original, name };
      save('town-appearance', profile);
      refreshProfile();
      toast('이 마을에서는 ‘' + name + '’로 만나요.');
    }
  } finally {
    naming = false;
  }
}
function onState(next) {
  const previousState = state;
  const roundEnded = !!previousState.round && !next.round;
  const awarded =
    !!next.finalResults && previousState.finalResults?.time !== next.finalResults.time;
  state = next;
  if (Number.isFinite(next.serverNow) && next.serverNow !== previousState.serverNow)
    serverOffset = next.serverNow - Date.now();

  document.querySelectorAll('[data-live-count]').forEach((el) => {
    const count = String(next.players.length);
    if (el.textContent !== count) el.textContent = count;
  });
  updateInvitation();
  if (next.closed) maintainScreen();
  const me = self();
  avoidDuplicateName(me);
  const travel = next.travel;
  const targets = travel?.memberIds;
  const sentHere = Array.isArray(targets) ? targets.includes(getId()) : !!targets?.[getId()];
  if (me && travel?.id && travel.id !== lastTravelId && sentHere && me.travelId === travel.id) {
    lastTravelId = travel.id;
    journey = null;
    world.cancel();
    restoreSpawn = true;
    if (!host() && roomNow() - travel.issuedAt < 30000) {
      if (photoMode) photo(false);
      gameSession?.controller?.close();
      dismiss();
      toast('진행자가 모두를 ' + AREAS[travel.area] + '으로 이동시켰어요.');
    }
  }
  if (me && (me.area || 'plaza') !== activeArea) switchArea(me.area || 'plaza');
  const visible = next.players.filter((p) => (p.area || 'plaza') === activeArea);
  if (me && restoreSpawn) {
    world.setPosition(me);
    restoreSpawn = false;
  }
  world.setPlayers(visible);
  if (journey?.area === activeArea && me && !restoreSpawn) {
    const { id } = journey;
    journey = null;
    world.go(id, id === 'journey' ? false : undefined);
  }
  const latestMessage = next.chat.at(-1);
  if (
    latestMessage &&
    latestMessage.id !== previousState.chat.at(-1)?.id &&
    !ignored.has(latestMessage.playerId) &&
    roomNow() - latestMessage.time < 4500 &&
    (!latestMessage.area || latestMessage.area === activeArea)
  )
    world.say(latestMessage.playerId, latestMessage.text);
  const book = journal();
  world.setCollectedRibbons?.(Object.keys(book.mine));
  world.setFloors?.(Math.max(0, ...next.scores.map((e) => e.games?.tower?.floors || 0)));

  const journalSignature = JSON.stringify([book.found, Object.keys(next.ribbons?.[getId()] || {})]);
  if (journalSignature !== journalVersion) {
    journalVersion = journalSignature;
    $('note-count').textContent = '말씀 ' + book.personal + '/12';
    if (currentModal === 'journal' && dialog.open) {
      const y = $('dialog-body').scrollTop;
      showJournal();
      $('dialog-body').scrollTop = y;
    }
  }
  if (inChurch() && previousState.players.some((p) => p.id === getId() && p.area === 'church')) {
    const before = new Map(previousState.players.map((p) => [p.id, p.instrument?.time]));
    const latest = visible
      .filter((p) => p.instrument && before.has(p.id) && before.get(p.id) !== p.instrument.time)
      .sort((a, b) => b.instrument.time - a.instrument.time || b.id.localeCompare(a.id))[0];
    if (
      latest &&
      (latest.instrument.time > lastCarolTime ||
        (latest.instrument.time === lastCarolTime && latest.id > lastCarolPlayer))
    ) {
      lastCarolTime = latest.instrument.time;
      lastCarolPlayer = latest.id;
      music.select(latest.instrument.name);
    }
  }
  const ornaments = next.ornaments.length + '|' + (next.ornaments.at(-1)?.id || '');
  if (activeArea === 'plaza' && ornaments !== decorVersion) {
    world.setDecorations(next.ornaments);
    decorVersion = ornaments;
  }
  if ($('tree-count')) $('tree-count').textContent = next.ornaments.length;
  treeEditor?.setDecorations(next.ornaments);
  const inside = next.players.filter((p) => p.area === 'church').length;
  if (inChurch())
    $('scene-name').textContent = '행복한제자교회 예배당 · ' + inside + '/' + CHURCH_CAPACITY;
  renderChat();
  connectionUI();
  const ms =
    next.players
      .map((p) =>
        [
          p.id,
          p.name,
          p.area,
          p.seat,
          p.hat,
          p.hairStyle,
          p.coat,
          p.accessory,
          p.hair,
          p.skin,
          p.trim,
          p.color,
          p.species,
          p.fur,
          p.marking,
        ].join('|'),
      )
      .join(',') + next.hostId;
  if (ms !== memberSignature) {
    if ($('area-counts')) $('area-counts').textContent = areaCounts();
    if (currentModal === 'people') peopleRows();
    if (currentModal === 'seats') updateSeatMap();
  }
  memberSignature = ms;
  const hs = [
    next.hostId,
    next.chatPaused,
    next.closed,
    next.round?.id,
    next.round?.finished.length,
    !!next.scores.length,
    next.finalResults?.time,
  ].join('|');
  if (currentModal === 'host' && dialog.open && hs !== hostSignature) showHost();
  hostSignature = hs;
  const rs = JSON.stringify([next.scores, next.officialScores, next.finalResults?.time]);
  if (rs !== rankSignature) {
    renderPassport();
    if (currentModal === 'ranking') rankRows();
    rankSignature = rs;
  }
  if (inJourney) return;
  gameSession?.controller?.update(next);
  if (gameSession?.mode === 'official' && gameSession.roundId !== next.round?.id) {
    gameSession.controller?.close();
    gameSession = null;
    toast('라운드가 끝났어요. 광장에서 결과를 확인하세요.');
  }
  const round = next.round;
  const invite = $('round-invite');
  invite.hidden =
    !round ||
    round.forced ||
    !round.members.includes(getId()) ||
    round.finished.includes(getId()) ||
    !!gameSession ||
    !!(round.endsAt && round.endsAt <= roomNow());
  if (!invite.hidden) {
    invite.textContent = (gamesById[round.gameId]?.title || '공식 경기') + ' 참가';
    invite.onclick = () => {
      invite.hidden = true;
      play(round.gameId, 'official');
    };
  }
  if (
    !wardrobeOpen &&
    connection &&
    round &&
    round.id !== seenRound &&
    round.members.includes(getId()) &&
    !round.finished.includes(getId()) &&
    (!round.endsAt || round.endsAt > roomNow())
  ) {
    seenRound = round.id;
    if (round.forced && (!host() || localOnly())) {
      play(round.gameId, 'official');
    }
  }
  if (
    (roundEnded || awarded) &&
    !gameSession &&
    !dialog.open &&
    !wardrobeOpen &&
    next.scores.length
  )
    showRanking(awarded ? 'ceremony' : 'official');
}
$('game-list').onclick = showCafeGames;
for (const [id, d] of [
  ['camera-plus', 1],
  ['camera-minus', -1],
]) {
  $(id).onclick = () => {
    world.zoomBy(d);
    $('village').focus({ preventScroll: true });
  };
}
$('camera-start').onclick = () => photo(true);
$('camera-end').onclick = () => photo(false);
$('camera-save').onclick = () => {
  try {
    savePhoto(world.capture());
  } catch {
    toast('기기의 화면 캡처를 이용해 주세요.');
  }
};
for (const id of ['love', 'hello'])
  $('pose-' + id).onclick = () => gesture(EMOTIONS.find((e) => e.id === id).text);
window.addEventListener('keydown', (e) => {
  if (photoMode && e.key === 'Escape') photo(false);
  if (e.key === 'Escape' && hostDocked() && !blocksWalk() && !wardrobeOpen) dismiss();
});
$('chat-input').onkeydown = (e) => {
  if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault();
};
let sendingChat = false;
async function postChat(text, typed = false) {
  const input = $('chat-input');
  if (!text || sendingChat || input.disabled) return;
  sendingChat = true;
  try {
    if ((await send('chat', { text })) && typed && input.value.trim() === text) input.value = '';
  } finally {
    sendingChat = false;
  }
}
for (const b of chatPanel.querySelectorAll('[data-greeting]'))
  b.onclick = () => postChat(b.dataset.greeting);
$('chat-form').onsubmit = (e) => {
  e.preventDefault();
  postChat($('chat-input').value.trim(), true);
};
function gesture(text) {
  world.emote(text);
  send('emote', { text });
}
$('chat-open').onclick = showChat;
$('people').onclick = showPeople;
$('daily').onclick = showJournal;
$('host-btn').onclick = () => (hostDocked() ? dismiss() : showHost());
$('town-menu').onclick = showTownMenu;
$('travel-open').onclick = showTravel;

function soundUI(enabled) {
  window.dispatchEvent(new CustomEvent('town:music', { detail: { enabled } }));
}
let audioKey;
const music = createCarolAudio({
  preference: false,
  onChange: soundUI,
});
function setMusicRole(role) {
  const settings = musicSettings(role, read);
  audioKey = settings.key;
  music.volume(settings.volume);
  music.preference(settings.enabled);
  pauseMusic();
}
function saveMusic() {
  if (audioKey) save(audioKey, { enabled: music.enabled(), volume: music.volume() });
}
function mountMusic(container, withToggle = true) {
  if (!container) return;
  const group = document.createElement('div');
  group.className = 'carol-level';
  group.innerHTML =
    (withToggle ? '<button type="button"></button>' : '<span>음악</span>') +
    '<input aria-label="배경 음악 음량" type="range" min="0" max="100"><output></output>';
  const slider = group.querySelector('input'),
    button = group.querySelector('button');
  function refresh() {
    slider.value = Math.round(music.volume() * 100);
    group.querySelector('output').textContent = slider.value + '%';
    if (button) {
      button.textContent = music.enabled() ? '음악 끄기' : '음악 켜기';
      button.setAttribute('aria-pressed', String(music.enabled()));
    }
  }
  if (button)
    button.onclick = async () => {
      await toggleMusic();
      refresh();
    };
  slider.oninput = () => {
    music.volume(+slider.value / 100);
    if (!music.enabled() && slider.valueAsNumber > 0) {
      music.preference(true);
      const toggle = $('settings-music');
      if (toggle) toggle.lastChild.textContent = '음악 끄기';
    }
    saveMusic();
    refresh();
  };
  refresh();
  container.append(group);
}
function pauseMusic() {
  music.pause(document.hidden || !!gameSession);
}
document.addEventListener('visibilitychange', pauseMusic);
window.addEventListener('pageshow', pauseMusic);
window.addEventListener('pagehide', (e) => {
  if (e.persisted) music.pause(true);
  else music.destroy();
});
function unlockMusic() {
  music.unlock();
}
window.addEventListener('pointerdown', unlockMusic, { capture: true, passive: true });
window.addEventListener('keydown', unlockMusic, { capture: true });
async function toggleMusic() {
  const enabled = !music.enabled();
  if (enabled && !music.volume()) music.volume(0.65);
  music.preference(enabled);
  saveMusic();
  if (enabled && !(await music.unlock())) toast('이 기기에서 음악을 재생할 수 없어요.');
  if (currentModal === 'menu') showTownMenu();
  if (currentModal === 'settings') settings();
}
soundUI(music.enabled());
icons();
refreshProfile();
renderChat();
const entryParams = new URL(location.href).searchParams;
const incoming = entryParams.get('room');
const onlineAvailable = townBackend() !== 'preview';
const loading = $('starting');
let attempt = 0;
let choice =
  entryParams.get('solo') === '1' && !incoming
    ? { room: 'solo-preview', solo: true }
    : incoming &&
        entryParams.getAll('room').length === 1 &&
        onlineAvailable &&
        EVENT_ROOM.test(extractRoom(incoming, true))
      ? { room: extractRoom(incoming, true) }
      : null;
let entryError =
  incoming && !choice
    ? onlineAvailable
      ? '초대 코드가 올바르지 않아요.'
      : '온라인 모임은 Firebase 설정 후 열려요.'
    : '';
function loadingStep(s) {
  loading.hidden = !s;
  $('load-step').textContent = s || '';
  if (s) performance.mark('town:loading');
}
function tryAgain(error) {
  return new Promise((resolve) => {
    showActions(
      'retry',
      '입장하지 못했어요',
      'wifi-off',
      [
        [
          choice?.room && !choice.solo ? '같은 방 다시 열기' : '다시 시도',
          'refresh-cw',
          () => {
            dismiss();
            resolve(true);
          },
        ],
        [
          '모임 선택',
          'arrow-left',
          () => {
            dismiss();
            resolve(false);
          },
        ],
      ],
      '<p class="modal-desc">' +
        esc(
          /[가-힣]/.test(String(error))
            ? error
            : '연결하지 못했어요. 인터넷 연결과 초대 링크를 확인하고 다시 입장해 주세요.',
        ) +
        '</p>',
    );
    dialog.addEventListener('close', () => resolve(false), { once: true });
  });
}
while (!connection) {
  loadingStep('');
  if (!choice?.room)
    choice = await chooseRoom({
      error: entryError,
      onlineAvailable,
      peer: townBackend() === 'peer',
    });
  room = choice.room;
  soloPreview = !!choice.solo;
  if (!soloPreview && !choice.createEvent) {
    try {
      const url = new URL(location.href);
      url.searchParams.delete('solo');
      url.searchParams.delete('mode');
      url.searchParams.set('room', room);
      history.replaceState(null, '', url);
      const retry = loading.querySelector('a');
      retry.href = url.href;
      retry.textContent = '같은 방 다시 열기';
    } catch {}
  }
  const key = 'town-wardrobe-visited:' + room;
  const token = ++attempt;
  const stop = new AbortController();
  status = 'connecting';
  connectionUI();
  invitePromise = null;
  inviteChoice = 0;
  let deadline;
  try {
    const timeout = (fallback) =>
      townBackend() === 'firebase'
        ? FIREBASE_JOIN_TIMEOUT_MS + 1000
        : townBackend() === 'peer'
          ? 16000
          : fallback;
    let name = choice.createEvent?.name || '';
    if (!choice.createEvent && !soloPreview) {
      loadingStep('초대받은 모임을 확인하고 있어요…');
      name = (
        await getEventInfo(room, {
          signal: AbortSignal.timeout(timeout(9000)),
        })
      ).name;
    }
    if (
      !choice.confirmed &&
      !(choice.solo ? read('town-wardrobe-completed-v2', false) : read(key, false))
    ) {
      loadingStep('');
      document.body.classList.toggle(
        'qr-entry',
        !choice.createEvent && !soloPreview && townBackend() === 'firebase',
      );
      try {
        await showProfile(true, name);
      } finally {
        document.body.classList.remove('qr-entry');
      }
      choice.confirmed = true;
      performance.mark('town:profileConfirmed');
    }
    loadingStep(soloPreview ? '마을에 입장 중…' : name + ' · 입장 중…');
    deadline = setTimeout(() => stop.abort(), timeout(11000));
    let first;
    const result = await connectTown({
      room,
      createEvent: choice.createEvent,
      solo: soloPreview,
      profile,
      signal: stop.signal,
      onState: (next) => {
        if (attempt === token) {
          if (connection) onState(next);
          else first = next;
        }
      },
      onStatus: (s) => {
        if (attempt !== token) return;
        status = s;
        if (s === 'reconnecting') restoreSpawn = true;
        connectionUI();
      },
    });
    if (stop.signal.aborted) {
      result.close();
      throw Error('입장이 지연되고 있어요. 연결을 확인하고 다시 시도해 주세요.');
    }
    connection = result;
    if (result.restoredProfile) {
      profile = result.restoredProfile;
      save('town-appearance', profile);
    }
    clearTimeout(deadline);
    performance.mark('town:roomJoined');
    save(key, true);
    save('town-wardrobe-completed-v2', true);
    try {
      const url = new URL(location.href);
      url.search = '';
      url.hash = '';
      url.searchParams.set(soloPreview ? 'solo' : 'room', soloPreview ? '1' : room);
      if (['firebase', 'peer'].includes(connection.mode))
        url.searchParams.set('via', connection.mode);
      history.replaceState(null, '', url);
    } catch {}
    refreshProfile();
    onState(result.initialState || first || state);
    setMusicRole(soloPreview ? 'solo' : host() ? 'host' : 'guest');
    maintainScreen();
    partyBridge = journeySession({
      connection,
      solo: soloPreview,
      room,
      getTown: () => state,
      getProfile: () => profile,
      effects: () => !effectsMuted(),
      showError: toast,
      setGate(open) {
        $('journey-invite').hidden = !open || host() || soloPreview;
        updateCall();
      },
      async invite(code) {
        const a = new URL(location.href);
        if (['firebase', 'peer'].includes(connection.mode))
          a.searchParams.set('via', connection.mode);
        invitePromise ??= inviteTargets(
          room,
          a.href,
          async () =>
            (await (await fetch('./api/lan', { cache: 'no-store' })).json()).origins || [],
        );
        const targets = await invitePromise;
        if (targets.reachable && code.isConnected && window.QRCode)
          renderInviteQR(code, targets.urls[inviteChoice] || targets.urls[0], 432);
      },
      setMusicStage(stage) {
        music.stage(stage);
      },
      mountMusic,
      setScene(active) {
        inJourney = active;
        updateCall();
        if (active) {
          journey = null;
          dismissHint();
          world?.cancel();
          world?.resetInput?.();
          if (photoMode) photo(false);
          gameSession?.controller?.close();
          document.querySelector('.event-projector[open]')?.close();
          document.querySelector('.wardrobe-dialog .wardrobe-edit')?.click();
          dismiss();
        }
        pauseMusic();
      },
    });
    if (connection.persistentAuth === false)
      toast('이 창에서는 새로고침하면 참여 정보가 끊겨요. 일반 브라우저로 입장해 주세요.');
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    loadingStep('');
    performance.mark('town:sceneReady');
    if (!inJourney) learnWalk();
    if (choice.createEvent && host()) toast('오른쪽 진행자 메뉴에서 초대 QR을 열 수 있어요.');
    else if (memoryOnly) toast('이번 실행에서만 저장돼요.');
  } catch (error) {
    clearTimeout(deadline);
    stop.abort();
    attempt++;
    connection?.close();
    connection = null;
    loadingStep('');
    entryError =
      error.name === 'AbortError' || error.name === 'TimeoutError'
        ? '연결 시간이 길어지고 있어요. 인터넷을 확인해 주세요.'
        : error.message || '모임에 연결할 수 없어요.';
    if (!(await tryAgain(entryError))) {
      if (!soloPreview)
        try {
          const url = new URL(location.href);
          url.searchParams.delete('room');
          history.replaceState(null, '', url);
        } catch {}
      choice = null;
      entryError = '';
    }
  }
}
