import { NAME_THREE, shuffledQuestionIds } from './name-three.js';

export const PARTY_VERSION = 1;
export const TEAM_COLORS = ['#d77568', '#6bb7b0', '#e0b75e', '#9b8dcd', '#77a36f', '#dc91b0'];
export const SLED_NAMES = { classic: '나무 썰매', reindeer: '순록 썰매', moon: '달빛 썰매' };
export const PARTY_ITEMS = {
  double: { name: '더블 주사위', hint: '주사위 두 개를 함께 굴려요.' },
  shield: { name: '눈꽃 방패', hint: '불리한 사건을 한 번 막아요.' },
  booster: { name: '썰매 부스터', hint: '이번 주사위에 3칸을 더해요.' },
  rewind: { name: '되감기 모래시계', hint: '이동하기 전에 주사위를 다시 굴려요.' },
};
export const BOARD_TILES = [
  ['start', '성탄 광장'],
  ['name3', '첫 선물'],
  ['event', '눈꽃 소식'],
  ['name3', '공방의 상자'],
  ['item', '선물 공방'],
  ['name3', '따뜻한 이야기'],
  ['normal', '숲의 쉼터'],
  ['event', '숲속 친구'],
  ['name3', '숲의 선물'],
  ['choice', '호수 갈림길'],
  ['name3', '겨울 생각'],
  ['item', '호숫가 상자'],
  ['event', '얼음 위에서'],
  ['name3', '추억의 선물'],
  ['normal', '달빛 다리'],
  ['name3', '마음의 선물'],
  ['event', '별빛 내리막'],
  ['choice', '언덕 갈림길'],
  ['item', '별의 선물'],
  ['name3', '기쁨의 상자'],
  ['normal', '예배당 뜰'],
  ['name3', '성탄의 마음'],
  ['event', '행운의 종'],
  ['name3', '마지막 선물'],
].map(([type, label], index) => ({ index, type, label }));
export const PARTY_MINIGAMES = [
  'race',
  'gifts',
  'escape',
  'bells',
  'stars',
  'pairs',
  'lanterns',
  'snowball',
  'tower',
  'preparation',
  'starlight',
];
export const PARTY_EVENTS = [
  {
    id: 'reindeer',
    title: '순록의 신나는 질주',
    text: '순록이 썰매를 끌어요. 3칸 앞으로!',
    move: 3,
  },
  { id: 'snowball', title: '눈덩이 대소동', text: '둥근 눈덩이가 굴러왔어요. 2칸 뒤로!', move: -2 },
  { id: 'ice', title: '빙판길 미끄럼', text: '빙글빙글! 얼음 위에서 조금 더 미끄러져요.', move: 0 },
  {
    id: 'snowdrift',
    title: '눈더미에 풍덩',
    text: '폭신한 눈더미에 빠졌어요. 1칸 뒤로!',
    move: -1,
  },
  { id: 'penguin', title: '펭귄의 안내', text: '친절한 펭귄을 따라 2칸 앞으로 가요.', move: 2 },
  { id: 'present', title: '선물 발견', text: '따뜻한 마음이 담긴 아이템을 발견했어요.', move: 0 },
  {
    id: 'cocoa',
    title: '따뜻한 코코아',
    text: '힘을 내요! 다음 불리한 사건을 한 번 막아요.',
    move: 0,
  },
  { id: 'downhill', title: '신나는 내리막', text: '바람을 가르며 3칸 앞으로!', move: 3 },
  {
    id: 'bell',
    title: '행운의 종소리',
    text: '조금 뒤에 있는 팀에게 응원을! 마지막 팀이 2칸 앞으로.',
    move: 2,
  },
];
const PHASES = new Set([
  'ready',
  'rolling',
  'rolled',
  'moving',
  'name3-think',
  'name3-answer',
  'name3-review',
  'event',
  'item',
  'choice',
  'turn-end',
  'mini-intro',
  'mini-playing',
  'mini-results',
  'finished',
]);
const integer = (n, a, b, fallback) =>
  Number.isFinite(Number(n)) ? Math.max(a, Math.min(b, Math.trunc(Number(n)))) : fallback;
const text = (n, size = 32) =>
  String(n ?? '')
    .replace(/[\u0000-\u001f<>]/g, ' ')
    .trim()
    .slice(0, size);
const clone = (value) => structuredClone(value);
function random(s, length) {
  s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0;
  return s.rng % length;
}
function requirePhase(s, ...phases) {
  if (!phases.includes(s.phase)) throw Error('현재 차례의 버튼을 사용해 주세요.');
}
function team(s, id = s.teams[s.turnIndex].id) {
  const t = s.teams.find((t) => t.id === id);
  if (!t) throw Error('팀을 확인해 주세요.');
  return t;
}
function log(s, message, now, extra = {}) {
  s.history.push({ at: now, round: s.round, message, ...extra });
  s.history = s.history.slice(-300);
}
export function partyStandings(s) {
  let last;
  return [...s.teams]
    .sort((a, b) => b.position - a.position)
    .map((t, i) => {
      const row = { ...t, rank: last?.position === t.position ? last.rank : i + 1 };
      last = row;
      return row;
    });
}
export function partyElapsed(s, now = Date.now()) {
  return Math.max(0, ((s.pausedAt || s.endedAt || now) - s.startedAt - (s.pausedMs || 0)) / 1000);
}
export function createParty(config = {}, now = Date.now()) {
  const input = Array.isArray(config.teams) ? config.teams : [];
  if (input.length < 2 || input.length > 6) throw Error('2팀부터 6팀까지 만들 수 있어요.');
  const seed = (Number(config.seed) || now) >>> 0;
  const teams = input.map((t, i) => ({
    id: 'team-' + (i + 1),
    name: text(t.name, 20) || `${i + 1}팀`,
    color: /^#[a-f\d]{6}$/i.test(t.color) ? t.color : TEAM_COLORS[i],
    sled: Object.hasOwn(SLED_NAMES, t.sled) ? t.sled : 'classic',
    members: (Array.isArray(t.members) ? t.members : String(t.members || '').split(/[,\n]/))
      .map((x) => text(x, 20))
      .filter(Boolean)
      .slice(0, 30),
    position: 0,
    rolls: 0,
    relay: 0,
    representative: 0,
    items: [],
    shield: false,
    finishedRound: null,
  }));
  if (new Set(teams.map((t) => t.name)).size !== teams.length)
    throw Error('팀 이름을 서로 다르게 정해 주세요.');
  return {
    version: PARTY_VERSION,
    id: text(config.id, 80) || 'party-' + now,
    revision: 1,
    rng: seed,
    seed,
    teams,
    turnIndex: 0,
    round: 1,
    phase: 'ready',
    startedAt: now,
    pausedAt: null,
    pausedMs: 0,
    endedAt: null,
    settings: {
      minutes: integer(config.minutes, 5, 120, 32),
      rounds: integer(config.rounds, 1, 30, 12),
      thinkSeconds: integer(config.thinkSeconds, 0, 15, 5),
      answerSeconds: integer(config.answerSeconds, 5, 90, 20),
      miniEvery: integer(config.miniEvery, 1, 10, 2),
      miniLimit: integer(config.miniLimit, 0, 12, 3),
      eventMode: config.eventMode !== false,
    },
    deck: shuffledQuestionIds(seed),
    questionIndex: 0,
    question: null,
    activeItem: null,
    roll: null,
    pendingMovement: null,
    finishingRound: null,
    miniCount: 0,
    mini: null,
    event: null,
    itemOffer: null,
    history: [],
    recentActions: [],
  };
}
export function validatePartySnapshot(value) {
  if (
    !value ||
    value.version !== PARTY_VERSION ||
    !PHASES.has(value.phase) ||
    !Array.isArray(value.teams) ||
    value.teams.length < 2 ||
    value.teams.length > 6
  )
    throw Error('행사 저장 파일을 확인해 주세요.');
  if (JSON.stringify(value).length > 250000) throw Error('행사 저장 파일이 너무 커요.');
  if (
    !Number.isInteger(value.turnIndex) ||
    !value.teams[value.turnIndex] ||
    !Number.isInteger(value.round) ||
    value.round < 1 ||
    value.round > 31
  )
    throw Error('차례 정보가 올바르지 않아요.');
  for (const t of value.teams)
    if (
      !/^team-[1-6]$/.test(t.id) ||
      !Number.isInteger(t.position) ||
      t.position < 0 ||
      t.position > 200 ||
      !Array.isArray(t.items) ||
      t.items.length > 2 ||
      t.items.some((x) => !PARTY_ITEMS[x])
    )
      throw Error('팀 기록이 올바르지 않아요.');
  if (
    new Set(value.teams.map((t) => t.id)).size !== value.teams.length ||
    !Number.isFinite(value.startedAt) ||
    !value.settings ||
    !Array.isArray(value.deck) ||
    new Set(value.deck).size !== value.deck.length ||
    value.deck.some((id) => !NAME_THREE.some((q) => q.id === id))
  )
    throw Error('행사 진행 정보가 올바르지 않아요.');
  if (
    !Array.isArray(value.history) ||
    !Array.isArray(value.recentActions) ||
    !Number.isInteger(value.revision) ||
    !Number.isInteger(value.questionIndex) ||
    value.questionIndex < 0 ||
    value.questionIndex > value.deck.length ||
    !Number.isFinite(value.pausedMs)
  )
    throw Error('저장된 진행 순서가 올바르지 않아요.');
  for (const t of value.teams)
    if (
      typeof t.name !== 'string' ||
      !/^#[a-f\d]{6}$/i.test(t.color) ||
      !Array.isArray(t.members) ||
      t.members.some((x) => typeof x !== 'string') ||
      ['rolls', 'relay', 'representative'].some((k) => !Number.isInteger(t[k]) || t[k] < 0)
    )
      throw Error('저장된 팀 정보가 올바르지 않아요.');
  for (const k of ['minutes', 'rounds', 'thinkSeconds', 'answerSeconds', 'miniEvery', 'miniLimit'])
    if (!Number.isInteger(value.settings[k]) || value.settings[k] < 0 || value.settings[k] > 120)
      throw Error('행사 시간 설정을 확인해 주세요.');
  if (value.settings.miniEvery < 1 || value.settings.rounds < 1 || value.settings.minutes < 1)
    throw Error('행사 주기 설정을 확인해 주세요.');
  if (
    value.phase.startsWith('name3-') &&
    (!NAME_THREE.some((q) => q.id === value.question?.id) ||
      !Number.isFinite(value.question?.deadline))
  )
    throw Error('말하기 순서 정보가 올바르지 않아요.');
  if (
    ['rolling', 'rolled'].includes(value.phase) &&
    (!value.roll?.id || ![1, 2].includes(value.roll?.count))
  )
    throw Error('주사위 진행 정보가 올바르지 않아요.');
  if (
    value.phase === 'moving' &&
    (!value.pendingMovement?.id ||
      !value.teams.some((t) => t.id === value.pendingMovement.teamId) ||
      !Number.isInteger(value.pendingMovement.to) ||
      value.pendingMovement.to < 0 ||
      value.pendingMovement.to > 200)
  )
    throw Error('썰매 이동 정보가 올바르지 않아요.');
  if (
    value.phase.startsWith('mini-') &&
    (!PARTY_MINIGAMES.includes(value.mini?.gameId) ||
      !value.mini?.results ||
      !value.mini?.representatives)
  )
    throw Error('미니게임 정보가 올바르지 않아요.');
  if (value.phase === 'event' && !PARTY_EVENTS.some((e) => e.id === value.event?.id))
    throw Error('사건 정보를 확인해 주세요.');
  if (value.phase === 'item' && !PARTY_ITEMS[value.itemOffer])
    throw Error('아이템 정보를 확인해 주세요.');
  return clone(value);
}
function checkFinish(s, t) {
  if (t.position >= 24) {
    t.finishedRound ??= s.round;
    s.finishingRound ??= s.round;
  }
}
function planMove(s, id, amount, event, trigger = false) {
  const t = team(s, id);
  s.pendingMovement = {
    id: `${s.id}-move-${s.revision}`,
    teamId: id,
    from: t.position,
    to: Math.max(0, t.position + amount),
    event,
    trigger,
  };
  s.phase = 'moving';
}
function finish(s, now, reason) {
  s.phase = 'finished';
  s.endedAt = now;
  s.endReason = reason;
  s.pendingMovement = null;
  log(s, '경기 종료 · ' + reason, now);
}
function miniSetup(s, now) {
  const gameId = PARTY_MINIGAMES[random(s, PARTY_MINIGAMES.length)];
  s.mini = {
    id: `${s.id}-mini-${s.miniCount + 1}`,
    gameId,
    seed: random(s, 0x7fffffff),
    results: {},
    representatives: Object.fromEntries(
      s.teams.map((t) => [
        t.id,
        t.members[t.representative % Math.max(1, t.members.length)] || t.name + ' 대표',
      ]),
    ),
    playingTeamId: null,
  };
  s.phase = 'mini-intro';
  log(s, '모든 팀이 함께 미니게임을 해요.', now);
}
function afterRound(s, now) {
  if (s.finishingRound === s.round)
    return finish(s, now, '같은 라운드의 모든 팀이 차례를 마쳤어요.');
  if (s.round >= s.settings.rounds) return finish(s, now, '설정한 라운드를 모두 마쳤어요.');
  if (s.round % s.settings.miniEvery === 0 && s.miniCount < s.settings.miniLimit)
    return miniSetup(s, now);
  s.round++;
  s.turnIndex = 0;
  s.phase = 'ready';
  s.activeItem = null;
}
function land(s, now) {
  const t = team(s),
    tile = BOARD_TILES[t.position % 24];
  if (t.position >= 24) {
    s.phase = 'turn-end';
    return;
  }
  if (tile.type === 'name3') {
    const qid = s.deck[s.questionIndex];
    if (!qid) {
      s.phase = 'turn-end';
      log(s, '준비한 선물상자를 모두 열었어요. 같은 문제는 다시 나오지 않아요.', now);
      return;
    }
    s.questionIndex++;
    const first = t.relay;
    t.relay = (t.relay + 1) % Math.max(1, t.members.length);
    s.question = {
      id: qid,
      accepted: 0,
      actor: 0,
      first,
      help: 0,
      deadline: now + s.settings.thinkSeconds * 1000,
    };
    s.phase = 'name3-think';
  } else if (tile.type === 'event') {
    const e = clone(PARTY_EVENTS[random(s, PARTY_EVENTS.length)]);
    if (e.id === 'ice') e.move = 1 + random(s, 4);
    e.teamId = e.id === 'bell' ? partyStandings(s).at(-1).id : t.id;
    e.blocked = false;
    s.event = e;
    s.phase = 'event';
  } else if (tile.type === 'item') {
    s.itemOffer = Object.keys(PARTY_ITEMS)[random(s, 4)];
    s.phase = 'item';
  } else if (tile.type === 'choice') s.phase = 'choice';
  else s.phase = 'turn-end';
}
export function reduceParty(current, action, now = Date.now()) {
  if (action.type === 'setup') return createParty(action.config, now);
  if (action.type === 'restore') {
    const restored = validatePartySnapshot(action.state);
    const checkpoint = Number.isFinite(restored.snapshotAt) ? restored.snapshotAt : now;
    const frozen = restored.pausedAt || checkpoint;
    if (restored.phase !== 'finished') {
      restored.pausedMs += Math.max(0, now - frozen);
      if (restored.question?.deadline) restored.question.deadline += Math.max(0, now - frozen);
      restored.pausedAt = now;
    }
    restored.revision = Math.max(current?.revision || 0, restored.revision) + 1;
    return restored;
  }
  if (!current) throw Error('먼저 팀을 만들어 주세요.');
  if (action.id && current.recentActions?.includes(action.id)) return current;
  const s = clone(current),
    t = team(s);
  if (s.pausedAt && !['resume', 'correct', 'end', 'restore'].includes(action.type))
    throw Error('쉬는 중이에요. 다시 시작한 뒤 진행해 주세요.');
  s.revision++;
  switch (action.type) {
    case 'pause':
      if (!s.pausedAt && s.phase !== 'finished') s.pausedAt = now;
      break;
    case 'resume':
      if (s.pausedAt) {
        const duration = now - s.pausedAt;
        s.pausedMs += duration;
        if (s.question?.deadline) s.question.deadline += duration;
        s.pausedAt = null;
      }
      break;
    case 'end':
      finish(s, now, '진행자가 현재 위치로 결과를 확정했어요.');
      break;
    case 'correct': {
      const target = team(s, action.teamId),
        from = target.position;
      target.position = integer(action.position, 0, 200, target.position);
      target.finishedRound = target.position >= 24 ? target.finishedRound || s.round : null;
      s.finishingRound = s.teams.some((x) => x.position >= 24) ? s.round : null;
      log(s, `${target.name} 이동 기록 정정: ${from} → ${target.position}`, now, {
        note: text(action.reason, 120),
      });
      break;
    }
    case 'useItem': {
      requirePhase(s, 'ready', 'rolled');
      const item = action.item,
        idx = t.items.indexOf(item);
      if (idx < 0 || !PARTY_ITEMS[item]) throw Error('가지고 있는 아이템을 골라 주세요.');
      if (item === 'rewind') {
        requirePhase(s, 'rolled');
        t.items.splice(idx, 1);
        s.roll = {
          ...s.roll,
          id: `${s.id}-roll-${s.revision}`,
          seed: random(s, 0x7fffffff),
          values: [],
          total: 0,
        };
        s.phase = 'rolling';
      } else {
        requirePhase(s, 'ready');
        if (item === 'shield') {
          if (t.shield) throw Error('이미 눈꽃 방패가 있어요.');
          t.shield = true;
        } else {
          if (s.activeItem) throw Error('이번 주사위에 이미 아이템을 준비했어요.');
          s.activeItem = item;
        }
        t.items.splice(idx, 1);
      }
      log(s, t.name + ' · ' + PARTY_ITEMS[item].name + ' 사용', now);
      break;
    }
    case 'roll':
      requirePhase(s, 'ready');
      s.roll = {
        id: `${s.id}-roll-${s.revision}`,
        seed: random(s, 0x7fffffff),
        count: s.activeItem === 'double' ? 2 : 1,
        values: [],
        total: 0,
      };
      s.phase = 'rolling';
      break;
    case 'diceResult': {
      requirePhase(s, 'rolling');
      if (
        action.rollId !== s.roll.id ||
        !Array.isArray(action.values) ||
        action.values.length !== s.roll.count ||
        action.values.some((v) => !Number.isInteger(v) || v < 1 || v > 6)
      )
        throw Error('멈춘 주사위의 윗면을 다시 확인해 주세요.');
      s.roll.values = action.values;
      s.roll.total =
        action.values.reduce((a, b) => a + b, 0) + (s.activeItem === 'booster' ? 3 : 0);
      s.phase = 'rolled';
      break;
    }
    case 'advance':
      requirePhase(s, 'rolled');
      t.rolls++;
      planMove(s, t.id, s.roll.total, 'dice', true);
      log(
        s,
        `${t.name} 주사위 ${s.roll.values.join('+')}${s.activeItem === 'booster' ? '+3' : ''} = ${s.roll.total}칸`,
        now,
      );
      break;
    case 'moveDone': {
      requirePhase(s, 'moving');
      const m = s.pendingMovement;
      if (action.motionId !== m.id) throw Error('현재 썰매의 이동을 기다려 주세요.');
      const target = team(s, m.teamId);
      target.position = m.to;
      checkFinish(s, target);
      s.pendingMovement = null;
      log(s, `${target.name} ${m.from} → ${m.to}칸`, now, { event: m.event });
      if (m.event === 'mini' && s.awardQueue) {
        const next = s.awardQueue.shift();
        if (next) {
          s.turnIndex = s.teams.findIndex((t) => t.id === next.teamId);
          planMove(s, next.teamId, next.bonus, 'mini', false);
        } else {
          s.awardQueue = null;
          if (s.finishingRound === s.round)
            finish(s, now, '모든 팀의 미니게임 보너스를 적용했어요.');
          else {
            s.round++;
            s.turnIndex = 0;
            s.phase = 'ready';
          }
        }
      } else if (m.trigger) land(s, now);
      else s.phase = 'turn-end';
      break;
    }
    case 'tick': {
      if (!s.question || now < s.question.deadline) return current;
      if (s.phase === 'name3-think') {
        s.phase = 'name3-answer';
        s.question.deadline = now + s.settings.answerSeconds * 1000;
      } else if (s.phase === 'name3-answer') s.phase = 'name3-review';
      else return current;
      break;
    }
    case 'answer': {
      requirePhase(s, 'name3-answer', 'name3-review');
      const value = integer(action.accepted, 0, 3, s.question.accepted);
      s.question.actor = Math.max(0, s.question.actor + value - s.question.accepted);
      s.question.accepted = value;
      if (value === 3) s.phase = 'name3-review';
      break;
    }
    case 'help':
      requirePhase(s, 'name3-answer');
      s.question.help++;
      s.question.actor++;
      break;
    case 'quizDone': {
      requirePhase(s, 'name3-answer', 'name3-review');
      const n = s.question.accepted,
        bonus = n === 3 ? 2 : n === 2 ? 1 : 0;
      log(s, `${t.name} Name 3 · ${n}개 성공 · ${bonus}칸 보너스`, now, {
        questionId: s.question.id,
      });
      s.question = null;
      if (bonus) planMove(s, t.id, bonus, 'quiz', false);
      else s.phase = 'turn-end';
      break;
    }
    case 'eventDone': {
      requirePhase(s, 'event');
      const e = s.event,
        target = team(s, e.teamId);
      if (e.move < 0 && target.shield) {
        target.shield = false;
        e.blocked = true;
        s.phase = 'turn-end';
        log(s, target.name + ' · 눈꽃 방패로 사건을 막았어요.', now);
      } else if (e.id === 'present') {
        s.itemOffer = Object.keys(PARTY_ITEMS)[random(s, 4)];
        s.phase = 'item';
      } else if (e.id === 'cocoa') {
        target.shield = true;
        s.phase = 'turn-end';
      } else if (e.move) planMove(s, target.id, e.move, e.id, false);
      else s.phase = 'turn-end';
      break;
    }
    case 'takeItem': {
      requirePhase(s, 'item');
      if (action.skip) {
        s.itemOffer = null;
        s.phase = 'turn-end';
        break;
      }
      if (t.items.length === 2) {
        if (!Number.isInteger(action.replace) || action.replace < 0 || action.replace > 1)
          throw Error('아이템을 하나 골라 바꾸거나 지나가세요.');
        t.items.splice(action.replace, 1);
      }
      t.items.push(s.itemOffer);
      log(s, t.name + ' · ' + PARTY_ITEMS[s.itemOffer].name + ' 획득', now);
      s.itemOffer = null;
      s.phase = 'turn-end';
      break;
    }
    case 'choose': {
      requirePhase(s, 'choice');
      if (!['safe', 'shortcut'].includes(action.route)) throw Error('이동할 길을 골라 주세요.');
      const delta = action.route === 'safe' ? 1 : random(s, 4) === 0 ? -1 : 3;
      if (delta < 0 && t.shield) {
        t.shield = false;
        s.phase = 'turn-end';
        log(s, '눈꽃 방패가 지름길의 눈더미를 막았어요.', now);
      } else planMove(s, t.id, delta, action.route === 'safe' ? 'path' : 'shortcut', false);
      break;
    }
    case 'next': {
      requirePhase(s, 'turn-end');
      s.event = null;
      s.roll = null;
      s.activeItem = null;
      if (s.turnIndex === s.teams.length - 1) afterRound(s, now);
      else {
        s.turnIndex++;
        s.phase = 'ready';
      }
      break;
    }
    case 'miniSelect':
      requirePhase(s, 'mini-intro');
      if (!PARTY_MINIGAMES.includes(action.gameId)) throw Error('대항전 종목을 골라 주세요.');
      s.mini.gameId = action.gameId;
      break;
    case 'miniSkip':
      requirePhase(s, 'mini-intro', 'mini-playing', 'mini-results');
      s.miniCount++;
      s.round++;
      s.turnIndex = 0;
      s.phase = 'ready';
      log(s, '미니게임을 건너뛰었어요.', now);
      break;
    case 'miniStart':
      requirePhase(s, 'mini-intro', 'mini-playing', 'mini-results');
      team(s, action.teamId);
      s.mini.playingTeamId = action.teamId;
      s.phase = 'mini-playing';
      break;
    case 'miniOpen':
      requirePhase(s, 'mini-intro');
      s.mini.playingTeamId = null;
      s.phase = 'mini-playing';
      break;
    case 'miniScore': {
      requirePhase(s, 'mini-intro', 'mini-playing', 'mini-results');
      team(s, action.teamId);
      if (
        action.miniId !== s.mini.id ||
        !Number.isFinite(action.rawScore) ||
        action.rawScore < (s.mini.gameId === 'snowball' ? -100000 : 0) ||
        action.rawScore > 1000000 ||
        !Number.isFinite(action.seconds) ||
        action.seconds < 0 ||
        action.seconds > 3600
      )
        throw Error('팀의 점수와 시간을 확인해 주세요.');
      s.mini.results[action.teamId] = {
        rawScore: Math.round(action.rawScore),
        seconds: Math.round(action.seconds * 100) / 100,
      };
      s.mini.playingTeamId = null;
      s.phase =
        Object.keys(s.mini.results).length === s.teams.length ? 'mini-results' : 'mini-playing';
      break;
    }
    case 'miniAwards': {
      requirePhase(s, 'mini-results');
      if (s.teams.some((t) => !s.mini.results[t.id]))
        throw Error('모든 팀의 결과를 먼저 확인해 주세요.');
      const sorted = [...s.teams].sort(
        (a, b) =>
          s.mini.results[b.id].rawScore - s.mini.results[a.id].rawScore ||
          s.mini.results[a.id].seconds - s.mini.results[b.id].seconds,
      );
      let previous = null,
        rank = 0;
      s.mini.awards = [];
      for (const [i, target] of sorted.entries()) {
        const result = s.mini.results[target.id];
        if (
          !previous ||
          result.rawScore !== previous.rawScore ||
          result.seconds !== previous.seconds
        )
          rank = i + 1;
        const bonus = rank === 1 ? 3 : rank === 2 ? 2 : 1;
        target.representative++;
        s.mini.awards.push({ teamId: target.id, rank, bonus });
        previous = result;
      }
      s.miniCount++;
      log(
        s,
        '미니게임 보너스 · ' +
          s.mini.awards.map((a) => team(s, a.teamId).name + ' ' + a.bonus + '칸').join(', '),
        now,
      );
      s.awardQueue = clone(s.mini.awards);
      const first = s.awardQueue.shift();
      s.turnIndex = s.teams.findIndex((t) => t.id === first.teamId);
      planMove(s, first.teamId, first.bonus, 'mini', false);
      break;
    }
    default:
      throw Error('알 수 없는 행사 동작이에요.');
  }
  if (action.id)
    s.recentActions = [...(s.recentActions || []), String(action.id).slice(0, 100)].slice(-64);
  return s;
}
