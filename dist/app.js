import { createVillage, drawPortrait } from './village.js';
import { GAMES, VERSES, getCollectedVerses, openGame } from './games.js';
import { connectTown, townBackend } from './town-net.js';
import { createSanctuary } from './sanctuary.js';
import { openWardrobe } from './wardrobe.js';
import { EMOTIONS } from './avatar.js';
import { CHURCH_CAPACITY, makeKey } from './room-core.js';
import { standings } from './standings.js';
import { SANCTUARY_PEWS, SANCTUARY_SEATS } from './sanctuary-layout.js';
import { chooseRoom, extractRoom, inviteTargets } from './room-entry.js';
import { createCarolAudio, carolTitle } from './carol-audio.js';
import { createTreeEditor } from './tree-decorations.js';
import {
  recordPoints,
  isBetterRecord,
  ARCADE_SCORE_TARGETS,
  gameRulesVersion,
  formatRecord,
} from './score-rules.js';
import { openParty } from './party-ui.js';
import { openRaffle } from './raffle-ui.js';
import { NATIVITY_VERSES, freshNativityProgress } from './nativity-model.js';
import { NATIVITY_LICENSE_NOTICE } from './nativity-texts.js';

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
const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};
let room = '',
  hostWelcome = false,
  invitePromise = null,
  inviteChoice = 0,
  lastCarolTime = -1,
  lastCarolPlayer = '';
let treeEditor = null;
let partySession = null,
  raffleSession = null,
  eventDeskTimer = null;
const RANKED_GAMES = GAMES.filter((g) => !g.cooperative);
const questSubscribers = new Set();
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
function openBoard() {
  if (!connection) return toast('마을 연결을 잠시 기다려 주세요.');
  dismiss();
  gameSession?.controller?.close();
  partySession?.close();
  partySession = openParty({
    room,
    playerId: getId(),
    localOnly: localOnly(),
    profile,
    games: RANKED_GAMES,
    openGame,
    getState: () => state,
    send: (type, payload) => connection.send(type, payload),
    effectsEnabled: () => read('town-effects', true),
    openQuest,
    openRaffle: openGiftRaffle,
    onClose: () => {
      partySession = null;
      pauseMusic();
    },
  });
  pauseMusic();
}
function openGiftRaffle() {
  if (!host() && !localOnly()) return toast('선물 추첨은 진행자의 화면에서 함께 즐겨 주세요.');
  dismiss();
  raffleSession?.close();
  raffleSession = openRaffle({
    room,
    playerId: getId(),
    getState: () => state,
    onClose: () => {
      raffleSession = null;
      pauseMusic();
    },
  });
  pauseMusic();
}
function openQuest(teamChoice) {
  if (!connection) return toast('마을 연결을 잠시 기다려 주세요.');
  if (gameSession?.id === 'verse') return;
  if (state.party && (host() || localOnly()) && !teamChoice) {
    show(
      'quest-team',
      '함께 말씀 여정',
      'book-open',
      '<p class="modal-desc">PC 한 대로는 팀을 번갈아 진행할 수 있어요. 각 팀의 조각과 낭독 기록을 따로 보관합니다.</p><div class="modal-actions">' +
        state.party.teams
          .map(
            (t) =>
              '<button class="btn gold" data-quest-team="' +
              esc(t.id) +
              '">' +
              esc(t.name) +
              '</button>',
          )
          .join('') +
        '<button class="btn subtle" data-quest-team="shared">모두 함께 한 그림</button></div>',
    );
    dialog
      .querySelectorAll('[data-quest-team]')
      .forEach((b) => (b.onclick = () => openQuest(b.dataset.questTeam)));
    return;
  }
  const membership = state.partyMembers?.[getId()];
  const teamId =
    typeof teamChoice === 'string'
      ? teamChoice
      : membership && state.party && membership.partyId === state.party.id
        ? membership.teamId
        : 'shared';
  const team = state.party?.teams.find((t) => t.id === teamId);
  dismiss();
  gameSession?.controller?.close();
  let position = { x: 365, y: 655, direction: 'front', walking: false };
  const session = { id: 'verse', mode: 'cooperative' };
  const getProgress = () => state.quests?.[teamId] || freshNativityProgress();
  const coop = {
    state: getProgress(),
    getState: getProgress,
    teamName: team?.name || '모두 함께하는 말씀 여정',
    storageKey:
      'christmas-town:quest:' +
      room +
      ':' +
      (teamId === 'shared' ? 'shared' : state.party?.id + ':' + teamId),
    isLeader: () => host() || localOnly() || state.questLeaders?.[teamId] === getId(),
    getPeers: () =>
      Object.entries(state.questPlayers || {})
        .filter(([id, p]) => id !== getId() && p.teamId === teamId)
        .map(([id, p]) => ({ ...state.players.find((x) => x.id === id), ...p, id })),
    subscribe: (fn) => {
      const listener = () => fn(getProgress());
      questSubscribers.add(listener);
      return () => questSubscribers.delete(listener);
    },
    send: async (action) => {
      if (action.type === 'collect') {
        const moved = await connection.send('questMove', {
          teamId,
          ...position,
          ...action.position,
        });
        if (!moved.ok) return moved;
      }
      return connection.send('quest', { teamId, action });
    },
  };
  gameSession = session;
  session.controller = openGame({
    id: 'verse',
    mode: 'cooperative',
    profile: { ...profile, id: getId() },
    musicEnabled: music.enabled(),
    coop,
    onMove: (p) => {
      position = p;
      connection.send('questMove', { teamId, ...p }).catch(() => {});
    },
    onComplete: () => {
      toast('다섯 말씀을 함께 읽었어요. 우리의 성탄 여정 완성!');
      renderPassport();
    },
    onClose: () => {
      if (gameSession === session) gameSession = null;
      connection.send('questLeave', {}).catch(() => {});
      pauseMusic();
      nav('plaza');
    },
  });
  connection.send('questMove', { teamId, ...position }).catch(() => {});
  pauseMusic();
}
function showEventDesk() {
  clearInterval(eventDeskTimer);
  const stages = [
    ['환영과 팀 소개', 5],
    ['합심 썰매 레이스', 32],
    ['협동 말씀 여정', 8],
    ['성탄 선물 추첨', 10],
    ['찬양과 마무리', 5],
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
      '</button></div><div class="modal-actions"><button id="desk-board" class="btn gold">합심 썰매 열기</button><button id="desk-quest" class="btn subtle">말씀 여정</button><button id="desk-raffle" class="btn subtle">선물 추첨소</button><button id="desk-church" class="btn subtle">예배당으로</button></div><p class="modal-note">진행 시계는 이 기기에 저장됩니다. 각 게임의 진행 저장·복원은 게임 안 운영 도구에서 할 수 있어요.</p>',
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
  $('desk-board').onclick = openBoard;
  $('desk-quest').onclick = () => openQuest();
  $('desk-raffle').onclick = openGiftRaffle;
  $('desk-church').onclick = () => {
    dismiss();
    switchArea('church');
  };
}
function connectionUI() {
  const alone = localOnly();
  $('online').textContent = alone
    ? '혼자 둘러보기'
    : status === 'reconnecting'
      ? '재연결 중'
      : status === 'offline'
        ? '연결 끊김'
        : status === 'connecting'
          ? '접속 중'
          : state.players.length + '명 접속';
  $('host-btn').hidden = false;
  $('invite').hidden = alone;
  $('chat-input').disabled = alone || status === 'offline';
  $('chat-send').disabled = alone || status === 'offline';
  $('chat-input').placeholder = alone
    ? '함께 모인 방에서 대화할 수 있어요'
    : '따뜻한 인사를 건네 보세요';
  const live = document.querySelector('.live-label');
  if (live)
    live.innerHTML = '<span></span> ' + (alone ? 'SOLO' : status === 'online' ? 'LIVE' : '연결 중');
  let note = $('town-connection-note');
  if (!note) {
    note = document.createElement('p');
    note.id = 'town-connection-note';
    note.className = 'town-connection-note';
    note.setAttribute('role', 'status');
    document.querySelector('.intro').after(note);
  }
  note.textContent = alone
    ? '혼자 둘러보기 · 다른 참가자와 연결되지 않으며, 게임 기록은 이 브라우저에만 남아요.'
    : status === 'reconnecting'
      ? '마을에 다시 연결하고 있어요. 연결되면 친구들과의 활동과 기록 저장이 이어져요.'
      : status === 'offline'
        ? '인터넷 연결을 확인해 주세요. 연결이 돌아오면 마을에 다시 입장해요.'
        : '';
  note.hidden = !note.textContent;
}
function showPreviewInfo() {
  show(
    'preview',
    '혼자 둘러보기',
    'sparkles',
    '<p class="modal-desc">지금은 혼자 즐기는 마을이에요. 다른 기기와 대화하거나 같은 경기에 참여하지 않으며, 기록은 이 브라우저에만 남아요.</p><a class="btn gold" href="' +
      esc(new URL(location.href).pathname) +
      '">모임 선택으로</a>',
  );
}
const labels = { star: '별', ball: '방울', heart: '하트', bell: '종' };
const paints = [
  ['#e7bd64', '금빛'],
  ['#d86f71', '겨울 장미'],
  ['#8fbedb', '눈꽃 파랑'],
  ['#85bb9c', '전나무'],
  ['#bd9ecf', '라일락'],
];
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
function makeScene(area) {
  const canvas = $('village');
  const config = {
    profile: { ...profile, id: getId() },
    onMove: (position) => {
      if (area === activeArea) send('move', { ...position, area }, true);
    },
    onInteract: (kind, value) => {
      if (dialog.open || gameSession || wardrobeOpen || area !== activeArea) return;
      if (kind === 'church' || kind === 'exit') return changeArea();
      if (kind === 'seat') return chooseSeat(value);
      if (kind === 'stand') return send('stand');
      if (kind === 'pulpit') return showDaily();
      if (kind === 'instrument') return performInstrument(value);
      if (kind === 'ranking') return showRanking();
      if (kind === 'tree') return showTree();
      if (kind === 'gifts') return gameInfo('gifts');
      if (kind === 'npc')
        show(
          'npc',
          '마을 주민의 이야기',
          'messages-square',
          '<p class="passage">' + esc(value) + '</p>',
        );
    },
  };
  return area === 'church' ? createSanctuary(canvas, config) : createVillage(canvas, config);
}
let world = makeScene('plaza');
async function changeArea() {
  if (areaPending) return;
  areaPending = true;
  try {
    await send('enterArea', { area: inChurch() ? 'plaza' : 'church' });
  } finally {
    areaPending = false;
  }
}
function switchArea(area) {
  world.destroy();
  activeArea = area;
  lastCarolTime = -1;
  lastCarolPlayer = '';
  music.area(area);
  const inside = inChurch();
  $('stage').classList.toggle('is-sanctuary', inside);
  $('scene-name').textContent = inside ? '별빛교회 예배당' : '별빛 교회 마당';
  $('village').setAttribute(
    'aria-label',
    inside
      ? '예배당 안. 빈 의자를 눌러 앉거나 강단과 악기를 눌러 보세요.'
      : '별빛 교회 마당. 원하는 곳을 누르거나 방향키로 이동하세요.',
  );
  $('world-card').setAttribute('aria-label', $('scene-name').textContent);
  $('move-tip').textContent = inside ? '빈 의자를 눌러 앉기' : '땅을 눌러 이동';
  $('area-door').innerHTML =
    icon(inside ? 'door-open' : 'church') +
    '<span>' +
    (inside ? '광장 나가기' : '예배당 입장') +
    '</span>';
  for (const id of ['seats', 'instruments']) $(id).hidden = !inside;
  for (const id of ['snow', 'tree']) $(id).hidden = inside;
  icons();
  world = makeScene(area);
  restoreSpawn = true;
  decorVersion = '';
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
function nav(key) {
  screenVersion++;
  document
    .querySelectorAll('[data-nav]')
    .forEach((b) => b.classList.toggle('active', b.dataset.nav === key));
}
function show(key, title, mark, html) {
  treeEditor?.destroy();
  treeEditor = null;
  screenVersion++;
  currentModal = key;
  $('dialog-title').textContent = title;
  $('dialog-icon').innerHTML = icon(mark);
  $('dialog-body').innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  icons();
}
function dismiss() {
  screenVersion++;
  if (dialog.open) dialog.close();
}
dialog.addEventListener('close', () => {
  treeEditor?.destroy();
  treeEditor = null;
  currentModal = '';
  nav('plaza');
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
  $('header-name').textContent = profile.name;
  drawPortrait($('header-portrait'), profile);
  world.setProfile({ ...profile, id: getId() });
}
function buttons(list, active, key) {
  return (
    '<div class="choices">' +
    list
      .map(
        ([v, label]) =>
          '<button type="button" class="choice" data-key="' +
          key +
          '" data-value="' +
          esc(v) +
          '" aria-pressed="' +
          (v === active) +
          '">' +
          esc(label) +
          '</button>',
      )
      .join('') +
    '</div>'
  );
}
function swatches(list, active, key) {
  return (
    '<div class="swatches">' +
    list
      .map(
        ([v, label]) =>
          '<button type="button" class="swatch" style="background:' +
          v +
          '" title="' +
          label +
          '" aria-label="' +
          label +
          '" data-key="' +
          key +
          '" data-value="' +
          v +
          '" aria-pressed="' +
          (v === active) +
          '"></button>',
      )
      .join('') +
    '</div>'
  );
}
async function showProfile(first = false) {
  if (wardrobeOpen) return;
  screenVersion++;
  wardrobeOpen = true;
  try {
    const next = await openWardrobe({
      profile,
      first: first === true,
      onSave: connection ? (look) => send('profile', look) : undefined,
    });
    if (!next) return;
    profile = next;
    save('town-appearance', profile);
    save('town-wardrobe-completed-v2', true);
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
  show(
    'tree',
    '우리 마을 트리',
    'tree-pine',
    '<p class="modal-desc">함께 달아 놓은 장식 <b id="tree-count">' +
      state.ornaments.length +
      '</b>개. 모양과 색을 고르고, <strong>아래 나무의 가지를 직접 눌러</strong> 자리를 정해요.</p><div class="tree-palette"><div><div class="modal-field">장식 모양</div>' +
      buttons(Object.entries(labels), selection.type, 'type') +
      '</div><div><div class="modal-field">장식 색깔</div>' +
      swatches(paints, selection.color, 'color') +
      '</div></div><canvas id="tree-placement" class="tree-placement" tabindex="0" role="img" aria-label="장식할 초록 가지를 눌러 선택하세요. 키보드는 방향키로 위치를 정할 수 있어요."></canvas><p class="tree-placement-hint" id="tree-placement-hint" role="status">초록 가지를 눌러 장식할 자리를 골라요.</p><div class="modal-actions"><button class="btn gold" id="hang" disabled>' +
      icon('plus') +
      '이 가지에 달기</button><button class="btn soft" id="tree-done">광장에서 보기</button></div>',
  );
  treeEditor = createTreeEditor($('tree-placement'), {
    decorations: state.ornaments,
    selection,
    onPick(point, message) {
      if (point) location = point;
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
        $('tree-placement-hint').textContent =
          '장식을 달았어요! 다음 장식도 원하는 가지에 달아 보세요.';
      }
      toast(labels[placed.type] + ' 장식을 선택한 가지에 달았어요.');
    } else if (button.isConnected) {
      button.disabled = false;
    }
    hanging = false;
    if (button.isConnected) button.disabled = !location;
  };
}
function showDaily() {
  show(
    'daily',
    inChurch() ? '강단의 말씀' : '광장의 말씀',
    'book-open',
    '<div class="passage"><b>누가복음 2:10–11</b><p>천사는 밤에 양을 지키던 목자들에게 모든 백성이 기뻐할 소식을 전했어요. 다윗의 동네에 구주, 곧 그리스도 주님이 태어나셨다는 소식이었어요.</p></div><p class="modal-note">본문을 어린이도 이해하기 쉽게 풀어썼어요. 성경을 펴서 누가복음 2장 8–20절을 함께 읽어 보세요.</p><div class="modal-actions"><button class="btn gold" id="try-verse">' +
      icon('scroll-text') +
      '말씀찾기 도전</button></div>',
  );
  $('try-verse').onclick = () => gameInfo('verse');
}
function showJournal() {
  const found = getCollectedVerses();
  nav('journal');
  const entries = found
    .map(
      (v) =>
        '<div class="journal-row">' +
        icon('scroll-text') +
        '<div><b>' +
        esc(v.ref) +
        '</b><p>' +
        esc(v.text) +
        '</p></div></div>',
    )
    .join('');
  show(
    'journal',
    '말씀 수첩',
    'book-open',
    '<p class="modal-desc">말씀찾기에서 발견한 쪽지 <b>' +
      found.length +
      ' / ' +
      (VERSES.length + NATIVITY_VERSES.length) +
      '</b>장</p><p class="modal-note">새 성탄 여정과 이전에 찾은 말씀을 함께 보관합니다. 조각 수집과 말씀 낭독 완료는 별도로 표시해요.</p>' +
      (entries ||
        '<div class="empty-box">아직 수첩이 비어 있어요.<br>말씀찾기에서 첫 쪽지를 찾아보세요.</div>') +
      '<p class="modal-note">' +
      esc(NATIVITY_LICENSE_NOTICE) +
      '</p><div class="modal-actions"><button class="btn gold" id="find-notes">' +
      icon('search') +
      '말씀찾기 도전</button></div>',
  );
  $('find-notes').onclick = () => gameInfo('verse');
}
function showHelp(credits = false) {
  const rows = [
    [
      'mouse-pointer-2',
      '마당을 걸어요',
      '휴대폰에서는 가고 싶은 땅을 누르세요. 컴퓨터에서는 방향키 또는 WASD로 움직여요.',
    ],
    [
      'message-circle',
      '마을과 대화해요',
      '주민과 이야기를 나누고 트리에 장식을 달아 보세요. 교회 문을 누르면 30석 예배당에 들어가 자리를 고르거나 밴드 악기를 연주할 수 있어요.',
    ],
    [
      'flag',
      '친구들과 경기해요',
      '모임을 만든 호스트가 행사 진행에서 QR을 띄우고 단체 경기를 시작해요. 누구든지 자유 시간에 기록을 남기거나 연습할 수 있어요.',
    ],
    [
      'trophy',
      '결과를 확인해요',
      '종목 순위는 실제 획득 점수로, 종합 순위는 12종목의 최고 숙련점 합계로 정해요. 개편된 종목을 처음 완주하면 이전 기록을 보관하고 새 방식의 개인 최고 기록을 시작해요. 말씀 쪽지는 이 기기의 수첩에 모여요.',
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
        ? '<p class="modal-note">아이콘은 <a href="https://github.com/lucide-icons/lucide" target="_blank" rel="noopener">Lucide</a>, 초대 코드는 <a href="https://github.com/davidshimjs/qrcodejs" target="_blank" rel="noopener">QRCode.js</a>, 한글 글꼴은 <a href="https://github.com/orioncactus/pretendard" target="_blank" rel="noopener">Pretendard</a>를 사용합니다. 주사위와 크레인 물리는 <a href="https://github.com/pmndrs/cannon-es" target="_blank" rel="noopener">cannon-es</a> (MIT)입니다. <a href="vendor/cannon-es.LICENSE" target="_blank">라이선스 보기</a></p>'
        : ''),
  );
}
function inviteContents(large = false) {
  if (localOnly()) return '';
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
  invitePromise ??= inviteTargets(room, location.href, async () => {
    const res = await fetch('./api/lan', { cache: 'no-store' });
    if (!res.ok) throw Error();
    return (await res.json()).origins || [];
  });
  const targets = await invitePromise;
  if (!card.isConnected) return;
  const select = card.querySelector('select'),
    input = card.querySelector('input'),
    qr = card.querySelector('.event-qr-image'),
    note = card.querySelector('.event-qr-note');
  if (status === 'local')
    note.textContent = '기기 연습 중이에요. 다른 휴대폰과 함께하려면 마을 서버를 실행하세요.';
  else if (!targets.reachable)
    note.textContent =
      '현재 주소는 이 컴퓨터에서 열려요. 같은 Wi-Fi에서 접속 가능한 서버 주소로 열어 주세요.';
  else if (targets.lan) note.textContent = '같은 Wi-Fi에 연결한 휴대폰 카메라로 QR을 비추세요.';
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
    if (!window.QRCode || !targets.reachable || status === 'local') return;
    try {
      new window.QRCode(qr, {
        text: select.value,
        width: large ? 416 : 288,
        height: large ? 416 : 288,
        colorDark: '#111b27',
        colorLight: '#ffffff',
        correctLevel: window.QRCode.CorrectLevel.M,
      });
    } catch {
      qr.textContent = '아래 초대 링크를 사용하세요.';
    }
  }
  select.onchange = display;
  display();
  if (large && targets.reachable && status !== 'local' && window.QRCode) {
    const expand = document.createElement('button');
    expand.type = 'button';
    expand.className = 'btn gold';
    expand.textContent = 'QR 크게 띄우기';
    qr.after(expand);
    expand.onclick = () => projectInvite(input.value);
  }
  card.querySelector('.event-copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(input.value);
      toast('초대 링크를 복사했어요.');
    } catch {
      input.select();
      toast(
        document.execCommand('copy')
          ? '초대 링크를 복사했어요.'
          : '선택된 초대 링크를 길게 눌러 복사하세요.',
      );
    }
  };
}
function projectInvite(url) {
  const sheet = document.createElement('dialog');
  sheet.className = 'event-projector';
  sheet.setAttribute('aria-labelledby', 'event-projector-title');
  sheet.innerHTML =
    '<div class="event-projector-body"><h2 id="event-projector-title">' +
    esc(eventName()) +
    '</h2><p>휴대폰 카메라로 방에 입장하세요</p><div class="event-qr-image" aria-label="참가자 입장 QR 코드"></div><p>' +
    esc(room) +
    ' · <span data-live-count></span>명 접속</p><button type="button">진행 화면으로</button></div>';
  sheet.querySelector('[data-live-count]').textContent = state.players.length;
  document.body.append(sheet);
  sheet.showModal();
  const box = sheet.querySelector('.event-qr-image');
  try {
    new window.QRCode(box, {
      text: url,
      width: 800,
      height: 800,
      colorDark: '#111b27',
      colorLight: '#fff',
      correctLevel: window.QRCode.CorrectLevel.M,
    });
  } catch {
    box.textContent = url;
  }
  sheet.querySelector('button').onclick = () => sheet.close();
  sheet.addEventListener('close', () => sheet.remove(), { once: true });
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
function peopleRows() {
  $('roster').innerHTML = state.players
    .map(
      (p) =>
        '<li>' +
        avatarHTML(p) +
        '<b>' +
        esc(p.name) +
        (p.id === getId() ? ' · 나' : '') +
        (p.area === 'church' ? ' · 예배당' : ' · 광장') +
        '</b>' +
        (p.id === state.hostId && !localOnly() ? '<span class="row-end">진행자</span>' : '') +
        '</li>',
    )
    .join('');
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
$('lobby-game-rank').innerHTML = gameOptions;
function scoreRows(filter, limit = Infinity) {
  const total = filter === 'total' || filter === 'ceremony';
  const pool = filter === 'ceremony' ? state.finalResults?.scores || [] : state.scores;
  const rows = standings(pool, total ? 'total' : filter).slice(0, limit);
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
          formatRecord(row.points, filter) +
          (row.seconds == null ? '' : '<span class="score-time">' + row.seconds + '초</span>') +
          '</strong></li>'
        );
      })
      .join('') +
    '</ol>'
  );
}
function renderPassport() {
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
    if (g.cooperative) {
      const q = state.quests?.[state.partyMembers?.[getId()]?.teamId || 'shared'];
      return (
        '<button class="passport-stamp ' +
        (q?.complete ? 'gold' : '') +
        '" data-passport="verse"><span class="stamp-art"><img src="art/nativity-puzzle.webp" alt=""></span><b>우리의 성탄 이야기</b><span>' +
        (q?.complete
          ? '다섯 말씀 낭독 완료'
          : Object.keys(q?.collected || {}).length + ' / 5조각 · 함께 읽기') +
        '</span></button>'
      );
    }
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
}
$('passport-stamps').onclick = (e) => {
  const button = e.target.closest('[data-passport]');
  if (button) gameInfo(button.dataset.passport);
};
function renderBoards() {
  $('award-state').textContent =
    (localOnly() ? '이 브라우저 기록 · ' : '실시간 · ') +
    (RANKED_GAMES.length * 100).toLocaleString('ko-KR') +
    '점';
  $('total-preview').innerHTML = scoreRows('total', 3);
  $('sport-preview').innerHTML = scoreRows($('lobby-game-rank').value, 3);
  renderPassport();
  if (currentModal === 'ranking') rankRows();
}
$('lobby-game-rank').onchange = renderBoards;
function rankRows() {
  $('rank-body').innerHTML = scoreRows(rankFilter);
  $('rank-description').textContent =
    rankFilter === 'ceremony'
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
  if (filter === 'verse') return openQuest();
  rankFilter = gamesById[filter] || filter === 'ceremony' ? filter : 'total';
  nav('ranking');
  show(
    'ranking',
    '광장 순위 게시판',
    'trophy',
    '<label class="modal-field" for="rank-filter">' +
      (localOnly() ? '나의 기록 · 이 브라우저에 저장' : '전체 참가자 순위') +
      '</label><select id="rank-filter" class="form-select"><option value="total">종합 랭킹 · 실시간 최고 기록</option>' +
      gameOptions +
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
function showHost() {
  if (localOnly()) return showEventDesk();
  const previousGame = currentModal === 'host' ? $('game-pick')?.value : null;
  const r = state.round,
    game = gamesById[r?.gameId],
    hostName = state.players.find((p) => p.id === state.hostId)?.name || '호스트 입장 대기';
  const title = host() ? '행사 진행' : '행사 현황';
  let body =
    '<p class="modal-desc">진행자 <b>' +
    esc(hostName) +
    '</b> · ' +
    '<span data-live-count>' +
    state.players.length +
    '</span>명이 이 방에 모였어요.</p>';
  if (r) {
    body +=
      '<div class="round-info"><b>' +
      esc(game?.title) +
      ' · 본경기</b><p class="modal-note">완주 ' +
      r.finished.length +
      ' / 참가 ' +
      r.members.length +
      '명</p><p class="modal-note">각자 기록 도전도 계속할 수 있어요. 함께 경기에 참여하려면 아래 버튼을 누르세요.</p></div><div class="modal-actions">' +
      (r.members.includes(getId()) && !r.finished.includes(getId())
        ? '<button class="btn gold" id="enter-round">본경기 입장</button>'
        : '') +
      (host() ? '<button class="btn subtle" id="end-round">라운드 마치기</button>' : '') +
      '</div>';
  } else if (host()) {
    body +=
      '<label class="modal-field" for="game-pick">다음 본경기</label><select id="game-pick" class="form-select">' +
      RANKED_GAMES.map((g) => '<option value="' + g.id + '">' + esc(g.title) + '</option>').join(
        '',
      ) +
      '</select><p class="modal-note">지금 이 방에 있는 참가자에게 같은 경기를 열어요. 이미 각자 플레이 중인 도전은 이어집니다.</p><div class="modal-actions"><button class="btn gold" id="begin-round">' +
      icon('flag') +
      '함께 시작하기</button></div>';
  } else
    body +=
      '<div class="empty-box">광장 자유 시간이에요.<br>원하는 미니게임에서 언제든 기록에 도전하세요.</div>';
  if (host() && !r && state.scores.length) {
    body +=
      '<div class="host-award"><p>' +
      (state.finalResults
        ? '시상 순위가 저장되어 있어요. 현재 기록으로 다시 발표할 수 있어요.'
        : '시상할 순간의 순위를 저장하세요. 이후에도 자유 도전과 실시간 순위 갱신은 계속돼요.') +
      '</p><button id="award" class="btn subtle">' +
      icon('trophy') +
      '최종 순위 발표</button></div>';
  }
  show(
    'host',
    title,
    'flag',
    (host() ? inviteContents(true) : '') +
      '<div class="modal-actions"><button class="btn gold" id="host-event-desk">60분 성탄 축제 진행표</button><button class="btn subtle" id="host-party-board">합심 썰매 레이스</button></div>' +
      body,
  );
  $('host-event-desk').onclick = showEventDesk;
  $('host-party-board').onclick = openBoard;
  if (previousGame && $('game-pick') && gamesById[previousGame])
    $('game-pick').value = previousGame;
  if (host()) mountInvite(dialog.querySelector('.event-qr-card'), true);
  if ($('award'))
    $('award').onclick = async () => {
      if (await send('publishResults')) showRanking('ceremony');
    };
  if ($('begin-round'))
    $('begin-round').onclick = async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      if (!(await send('start', { gameId: $('game-pick').value }))) b.disabled = false;
    };
  if ($('end-round'))
    $('end-round').onclick = async () => {
      if (await send('end')) {
        dismiss();
        toast('이번 라운드를 마쳤어요.');
      }
    };
  if ($('enter-round')) $('enter-round').onclick = () => play(r.gameId, 'official');
}
let playPending = false;
async function play(id, mode = 'challenge') {
  if (id === 'verse') return openQuest();
  if (playPending) return;
  const launchVersion = screenVersion;
  const round = mode === 'official' ? state.round : null;
  if (
    mode === 'official' &&
    (!round ||
      round.gameId !== id ||
      !round.members.includes(getId()) ||
      round.finished.includes(getId()))
  )
    return toast('참여할 수 있는 본경기를 확인해 주세요.');
  const attemptId = mode === 'challenge' ? makeKey() : null;
  if (attemptId) {
    playPending = true;
    const ok = await send('startAttempt', { gameId: id, attemptId });
    playPending = false;
    if (!ok || launchVersion !== screenVersion || wardrobeOpen) return;
  }
  dismiss();
  if (gameSession) {
    gameSession.controller?.close();
    gameSession = null;
  }
  const session = { roundId: round?.id, mode, id, attemptId };
  gameSession = session;
  pauseMusic();
  const started = openGame({
    id,
    mode,
    musicEnabled: music.enabled(),
    profile: { ...profile, id: getId() },
    round,
    players: state.players,
    onMove: (p) => {
      if (mode === 'official') send('gameMove', { ...p, id, roundId: round.id }, true);
    },
    onFinish: async (result) => {
      if (mode === 'practice') return { ok: true };
      const previous = state.scores.find((p) => p.id === getId())?.games?.[id];
      const improved = isBetterRecord(result, previous, id);
      const ok = await send(mode === 'challenge' ? 'finishAttempt' : 'finish', {
        ...result,
        gameId: id,
        ...(mode === 'challenge' ? { attemptId } : { roundId: round.id }),
      });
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
    onRetry: mode !== 'official' ? () => play(id, mode) : undefined,
    onClose: () => {
      if (gameSession === session) gameSession = null;
      pauseMusic();
      nav('plaza');
    },
  });
  session.controller = started;
}
function gameInfo(id) {
  if (id === 'verse') return openQuest();
  const g = gamesById[id];
  if (!g) return;
  const active =
    state.round?.gameId === id &&
    state.round.members.includes(getId()) &&
    !state.round.finished.includes(getId());
  const best = state.scores.find((p) => p.id === getId())?.games?.[id];
  show(
    'game-info',
    g.title,
    'gamepad-2',
    '<img class="modal-art" src="' +
      esc(g.image) +
      '" alt=""><p class="modal-desc">' +
      esc(g.description || g.subtitle) +
      '</p><div class="round-info"><b>' +
      esc(g.ref) +
      '</b><p class="modal-note">' +
      (best
        ? '나의 최고 기록 ' +
          formatRecord(recordPoints(best, id), id) +
          ' · ' +
          best.seconds +
          '초' +
          (ARCADE_SCORE_TARGETS[id] ? ' · 종합 숙련점 ' + best.score + '/100' : '') +
          (id !== 'tower' && best.rulesVersion !== gameRulesVersion(id)
            ? ' · 이전 방식 기록. 새 도전부터 개편된 기록으로 갱신해요.'
            : '') +
          (best.legacyConverted || !Number.isFinite(best.rawScore) ? ' · 이전 기록 환산' : '')
        : '아직 기록이 없어요. 첫 도전을 시작해 보세요.') +
      '</p><p class="modal-note">진행자 없이 언제든 도전 · 최고 점수 자동 갱신 · 같은 점수면 더 짧은 시간</p></div><div class="modal-actions">' +
      '<button class="btn gold" id="challenge">' +
      icon('flag') +
      '기록 도전</button>' +
      (active ? '<button class="btn subtle" id="join-game">본경기 입장</button>' : '') +
      '<button class="btn subtle" id="practice">' +
      icon('play') +
      '부담 없이 연습</button></div>',
  );
  $('practice').onclick = () => play(id, 'practice');
  $('challenge').onclick = () => play(id, 'challenge');
  if ($('join-game')) $('join-game').onclick = () => play(id, 'official');
}
const strip = $('game-cards');
$('game-count').textContent = GAMES.length;
strip.innerHTML = GAMES.map(
  (g) =>
    '<article class="game-entry"><button class="game-tile" data-game="' +
    g.id +
    '"><span class="game-poster"><img src="' +
    esc(g.image) +
    '" alt=""><span class="genre">' +
    esc(g.category) +
    '</span></span><span class="tile-body"><span><strong>' +
    esc(g.title) +
    '</strong><small>' +
    esc(g.subtitle) +
    '</small></span><span class="tile-play">' +
    icon('play') +
    '</span></span></button>' +
    (g.cooperative
      ? ''
      : '<button class="game-rank-link" data-ranking="' +
        g.id +
        '" aria-label="' +
        esc(g.title) +
        ' 종목 순위 보기" title="종목 순위 보기">' +
        icon('trophy') +
        '</button>') +
    '</article>',
).join('');
strip.onclick = (e) => {
  const ranking = e.target.closest('[data-ranking]');
  if (ranking) return showRanking(ranking.dataset.ranking);
  const b = e.target.closest('[data-game]');
  if (b) gameInfo(b.dataset.game);
};
function carousel(dir) {
  const step = strip.children[1].offsetLeft - strip.children[0].offsetLeft;
  strip.scrollBy({
    left: step * dir,
    behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
  });
}
function carouselState() {
  $('game-prev').disabled = strip.scrollLeft < 3;
  $('game-next').disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 3;
}
$('game-prev').onclick = () => carousel(-1);
$('game-next').onclick = () => carousel(1);
strip.addEventListener('scroll', carouselState, { passive: true });
new ResizeObserver(carouselState).observe(strip);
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
        : '별빛 교회 마당에 오신 걸 환영해요! 친구들과 반갑게 인사해요.',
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
    .map((m) =>
      row(
        '<span class="chat-avatar"><canvas width="58" height="58" data-sender="' +
          esc(m.playerId) +
          '"></canvas></span>',
        m.name + (m.playerId === getId() ? ' · 나' : ''),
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
function onState(next) {
  const previousState = state;
  const roundEnded = !!previousState.round && !next.round;
  const awarded =
    !!next.finalResults && previousState.finalResults?.time !== next.finalResults.time;
  state = next;
  partySession?.update(next);
  for (const fn of questSubscribers) fn(next);
  document.querySelectorAll('[data-live-count]').forEach((el) => {
    const count = String(next.players.length);
    if (el.textContent !== count) el.textContent = count;
  });
  if (hostWelcome && host() && !partySession && !raffleSession) {
    hostWelcome = false;
    showHost();
  }
  const me = self();
  if (me && (me.area || 'plaza') !== activeArea) switchArea(me.area || 'plaza');
  const visible = next.players.filter((p) => (p.area || 'plaza') === activeArea);
  if (me && restoreSpawn) {
    world.setPosition(me);
    restoreSpawn = false;
  }
  world.setPlayers(visible);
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
  if (!inChurch() && ornaments !== decorVersion) {
    world.setDecorations(next.ornaments);
    decorVersion = ornaments;
  }
  if ($('tree-count')) $('tree-count').textContent = next.ornaments.length;
  treeEditor?.setDecorations(next.ornaments);
  const inside = next.players.filter((p) => p.area === 'church').length;
  $('area-door').title = inChurch()
    ? '교회 마당으로 나가기'
    : '예배당 입장 · ' + inside + ' / ' + CHURCH_CAPACITY + '명';
  if (inChurch())
    $('scene-name').textContent = '별빛교회 예배당 · ' + inside + '/' + CHURCH_CAPACITY;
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
    if (currentModal === 'people') peopleRows();
    if (currentModal === 'seats') updateSeatMap();
  }
  memberSignature = ms;
  const hs = [
    next.hostId,
    next.round?.id,
    next.round?.finished.length,
    !!next.scores.length,
    next.finalResults?.time,
  ].join('|');
  if (currentModal === 'host' && hs !== hostSignature) showHost();
  hostSignature = hs;
  const rs = JSON.stringify([next.scores, next.finalResults?.time, next.quests]);
  if (rs !== rankSignature) {
    renderBoards();
    rankSignature = rs;
  }
  gameSession?.controller?.update(next);
  if (gameSession?.mode === 'official' && gameSession.roundId !== next.round?.id) {
    gameSession.controller?.close();
    gameSession = null;
    toast('라운드가 끝났어요. 광장에서 결과를 확인하세요.');
  }
  if (!wardrobeOpen && next.round && next.round.id !== seenRound) {
    seenRound = next.round.id;
    if (next.round.members.includes(getId()) && !next.round.finished.includes(getId())) {
      if (!gameSession && !playPending && !partySession && !raffleSession)
        play(next.round.gameId, 'official');
      else toast('단체 경기가 열렸어요. 현재 도전 후 행사 진행에서 참여할 수 있어요.');
    }
  }
  if (
    (roundEnded || awarded) &&
    !gameSession &&
    !partySession &&
    !raffleSession &&
    !dialog.open &&
    !wardrobeOpen &&
    next.scores.length
  )
    showRanking();
}
$('all-scores').onclick = showRanking;
$('chat-form').onsubmit = async (e) => {
  e.preventDefault();
  const input = $('chat-input'),
    text = input.value.trim();
  if (text && (await send('chat', { text }))) {
    if (input.value.trim() === text) input.value = '';
    input.focus();
  }
};
function gesture(text) {
  world.emote(text);
  send('emote', { text });
}
$('greet').onclick = showEmotions;
$('area-door').onclick = changeArea;
$('seats').onclick = showSeats;
$('instruments').onclick = showInstruments;
$('snow').onclick = () => gesture('눈송이 퐁!');
$('account').onclick = showProfile;
$('edit-avatar').onclick = showProfile;
$('tree').onclick = showTree;
$('people').onclick = showPeople;
$('invite').onclick = showInvite;
$('daily').onclick = showDaily;
$('host-btn').onclick = showHost;
$('party-open').onclick = openBoard;
$('quest-open').onclick = () => openQuest();
$('raffle-open').onclick = openGiftRaffle;
$('event-desk-open').onclick = showEventDesk;
$('help').onclick = () => showHelp();
$('credits').onclick = () => showHelp(true);
function zoom() {
  const on = $('world-card').classList.toggle('enlarged');
  $('expand').setAttribute('aria-label', on ? '광장 원래 크기' : '광장 크게 보기');
  $('expand').innerHTML = icon(on ? 'minimize' : 'maximize');
  icons();
}
$('expand').onclick = zoom;
document.addEventListener('keydown', (e) => {
  if (
    e.key === 'Escape' &&
    !dialog.open &&
    !gameSession &&
    $('world-card').classList.contains('enlarged')
  )
    zoom();
});
document.querySelectorAll('[data-nav]').forEach(
  (b) =>
    (b.onclick = () => {
      const key = b.dataset.nav;
      if (key === 'journal') return showJournal();
      if (key === 'ranking') return showRanking();
      nav(key);
      $(key).scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
        block: 'start',
      });
    }),
);
window.addEventListener('town:verse-found', () => {
  if (currentModal === 'journal') showJournal();
});

function soundUI(enabled) {
  const b = $('sound');
  b.innerHTML = icon(enabled ? 'volume-2' : 'volume-x');
  b.setAttribute('aria-pressed', String(enabled));
  b.title = b.ariaLabel = enabled ? '배경음악 끄기' : '배경음악 켜기';
  icons();
  window.dispatchEvent(new CustomEvent('town:music', { detail: { enabled } }));
}
const music = createCarolAudio({
  preference: read('town-music-preference', null),
  onChange: soundUI,
});
function pauseMusic() {
  music.pause(document.hidden || !!gameSession || !!partySession || !!raffleSession);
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
$('sound').onclick = async () => {
  const enabled = !music.enabled();
  music.preference(enabled);
  save('town-music-preference', enabled);
  if (enabled && !(await music.unlock())) toast('이 기기에서 음악을 재생할 수 없어요.');
};
soundUI(music.enabled());
icons();
refreshProfile();
renderChat();
renderBoards();
const entryParams = new URL(location.href).searchParams;
const incoming = entryParams.get('room');
const onlineAvailable = townBackend() !== 'preview';
let choice =
  entryParams.get('solo') === '1'
    ? { room: 'solo-preview', solo: true }
    : incoming && onlineAvailable
      ? { room: extractRoom(incoming, true) }
      : null;
let entryError = incoming && !choice?.room ? '초대 주소의 방 코드를 확인해 주세요.' : '';
if (!onlineAvailable && incoming) entryError = '함께 모이는 기능은 연결 준비 중이에요.';
while (!connection) {
  if (!choice?.room)
    choice = await chooseRoom({ error: entryError, previous: choice?.room || '', onlineAvailable });
  room = choice.room;
  soloPreview = !!choice.solo;
  status = 'connecting';
  connectionUI();
  invitePromise = null;
  inviteChoice = 0;
  if (!read('town-wardrobe-completed-v2', false)) await showProfile(true);
  try {
    hostWelcome = !!choice.createEvent;
    connection = await connectTown({
      room,
      createEvent: choice.createEvent,
      solo: soloPreview,
      profile,
      onState,
      onStatus: (s) => {
        status = s;
        if (s === 'reconnecting') restoreSpawn = true;
        connectionUI();
      },
    });
    const nextURL = new URL(location.href);
    if (soloPreview) {
      nextURL.searchParams.delete('room');
      nextURL.searchParams.set('solo', '1');
    } else {
      nextURL.searchParams.delete('solo');
      nextURL.searchParams.set('room', room);
    }
    history.replaceState(null, '', nextURL);
    refreshProfile();
    onState(state);
  } catch (error) {
    status = 'reconnecting';
    $('online').textContent = '연결 실패';
    hostWelcome = false;
    entryError = error.message || '행사방에 연결하지 못했어요.';
    choice = await chooseRoom({ error: entryError, previous: room, onlineAvailable });
  }
}
