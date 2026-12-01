// Shared rules for the Node server and single-browser rehearsal.
import { SANCTUARY_ENTRY, SANCTUARY_SEATS } from './sanctuary-layout.js';
import { isTreeBranch } from './tree-layout.js';
import {
  arcadeMastery,
  isArcade,
  isBetterRecord,
  recordPoints,
  LEGACY_GAME_IDS,
  ONE_BUTTON_VERSION,
  usesOneButton,
} from './score-rules.js';
export const gameIds = [
  'verse',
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
export const CHURCH_CAPACITY = 30;
export const peerLifetime = 45000;
export const sharedActions = ['start', 'end', 'finish', 'chat', 'ornament'];
export const cleanText = (value, max) =>
  typeof value === 'string'
    ? Array.from(
        value
          .normalize('NFC')
          .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu, ' ')
          .trim(),
      )
        .slice(0, max)
        .join('')
    : '';
const color = (value, fallback) => (/^#[\da-f]{6}$/i.test(value) ? value : fallback);
const coord = (n, fallback) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : fallback);
export function freshState() {
  return {
    players: [],
    hostId: null,
    round: null,
    chat: [],
    ornaments: [],
    scores: [],
    finalResults: null,
  };
}
const appearanceOptions = {
  species: ['human', 'dog', 'cat', 'rabbit', 'fox', 'bear'],
  marking: ['plain', 'blaze', 'patch', 'speckles'],
  hat: ['beanie', 'santa', 'earmuffs', 'none', 'beret', 'antlers', 'headband'],
  hairStyle: ['short', 'bob', 'curl', 'braid', 'tuft'],
  coat: ['parka', 'duffle', 'knit', 'cape', 'quilt', 'cardigan', 'overalls', 'pea'],
  accessory: ['scarf', 'glasses', 'satchel', 'bow', 'none', 'brooch', 'camera'],
};
export function setAppearance(player, profile = {}) {
  player.name = cleanText(profile.name, 16) || player.name || '마을 친구';
  player.color = color(profile.color, player.color || '#B95756');
  player.skin = color(profile.skin, player.skin || '#F3C99E');
  player.hair = color(profile.hair, player.hair || '#573B36');
  player.trim = color(profile.trim, player.trim || '#f4da9d');
  player.fur = color(profile.fur, player.fur || '#cf9b70');
  for (const [field, values] of Object.entries(appearanceOptions)) {
    player[field] = values.includes(profile[field]) ? profile[field] : player[field] || values[0];
  }
}
export function newPlayer(id, profile, now = Date.now()) {
  const x = 0.32 + (parseInt(id.slice(0, 4), 16) / 65535) * 0.38;
  const y = 0.77 + (parseInt(id.slice(4, 8), 16) / 65535) * 0.13;
  const player = {
    id,
    joinedAt: now,
    x,
    y,
    area: 'plaza',
    seat: null,
    direction: 'front',
    game: null,
    emote: '',
    emoteUntil: 0,
  };
  setAppearance(player, profile);
  return player;
}
export function identifyHost(state) {
  state.players.sort((a, b) => a.joinedAt - b.joinedAt || a.id.localeCompare(b.id));
  state.hostId = state.event
    ? (state.players.find((p) => p.id === state.event.creatorId)?.id ?? null)
    : (state.players[0]?.id ?? null);
  return state;
}
export function makeKey() {
  return [...crypto.getRandomValues(new Uint8Array(12))]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('');
}
export function updateBestRecord(state, player, payload, recordId, now) {
  const arcade = isArcade(payload.gameId);
  const rawScore = recordPoints(payload, payload.gameId);
  const points = arcade
    ? arcadeMastery(payload.gameId, rawScore)
    : Math.min(100, Math.round(payload.score));
  const seconds = Math.round(payload.seconds * 100) / 100;
  const record = {
    score: points,
    seconds,
    roundId: recordId,
    at: now,
    ...(usesOneButton(payload.gameId) &&
    Number.isInteger(payload.rulesVersion) &&
    payload.rulesVersion >= 1 &&
    payload.rulesVersion <= ONE_BUTTON_VERSION
      ? { rulesVersion: payload.rulesVersion }
      : {}),
    ...(arcade
      ? { rawScore, ...(!Object.hasOwn(payload, 'rawScore') ? { legacyConverted: true } : {}) }
      : {}),
  };
  let entry = state.scores.find((record) => record.id === player.id);
  if (!entry) {
    entry = {
      id: player.id,
      name: player.name,
      color: player.color,
      total: 0,
      games: {},
      rounds: 0,
    };
    state.scores.push(entry);
  }
  entry.name = player.name;
  entry.color = player.color;
  entry.rounds++;
  const previous = entry.games[payload.gameId];
  if (
    previous &&
    usesOneButton(payload.gameId) &&
    (record.rulesVersion || 1) > (previous.rulesVersion || 1)
  ) {
    entry.previousGames ||= {};
    entry.previousGames[payload.gameId] = { ...previous };
  }
  const improved = isBetterRecord(record, previous, payload.gameId);
  if (improved) entry.games[payload.gameId] = record;
  entry.total = Object.values(entry.games).reduce((sum, game) => sum + game.score, 0);
  entry.latest = { gameId: payload.gameId, ...record, improved };
  state.scores.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'ko'));
  return improved;
}
function validResult(payload) {
  if (
    isArcade(payload.gameId) &&
    !(LEGACY_GAME_IDS.includes(payload.gameId) && !Object.hasOwn(payload, 'rawScore')) &&
    (!Number.isInteger(payload.rawScore) ||
      payload.rawScore < -100000 ||
      payload.rawScore > 1000000 ||
      (payload.gameId !== 'snowball' && payload.rawScore < 0))
  )
    throw Error('종목 점수를 확인해 주세요.');
  if (
    !Number.isFinite(payload.score) ||
    !Number.isFinite(payload.seconds) ||
    payload.score < 0 ||
    payload.score > 100 ||
    payload.seconds < 0 ||
    payload.seconds > 3600
  )
    throw Error('경기 기록을 확인해 주세요.');
}
export function applyAction(state, playerId, type, payload = {}, now = Date.now()) {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) throw Error('다시 입장해 주세요.');
  if (!payload || typeof payload !== 'object') throw Error('동작을 확인해 주세요.');
  switch (type) {
    case 'startAttempt': {
      if (!gameIds.includes(payload.gameId) || !/^[a-f0-9]{24}$/.test(payload.attemptId))
        throw Error('도전 종목을 다시 골라 주세요.');
      if (player.attempt?.id === payload.attemptId) break;
      player.attempt = {
        id: payload.attemptId,
        gameId: payload.gameId,
        startedAt: now,
        finished: false,
      };
      break;
    }
    case 'finishAttempt': {
      const attempt = player.attempt;
      if (!attempt || attempt.id !== payload.attemptId || attempt.gameId !== payload.gameId)
        throw Error('새 도전을 시작한 뒤 기록을 남겨 주세요.');
      // Repeated requests after a lost response are safe and never add a second score.
      if (attempt.finished) break;
      validResult(payload);
      if (
        now - attempt.startedAt > 3600000 ||
        now - attempt.startedAt < 1000 ||
        payload.seconds > (now - attempt.startedAt) / 1000 + 2
      )
        throw Error('도전 시간이 맞지 않아요. 새 도전을 시작해 주세요.');
      updateBestRecord(state, player, payload, attempt.id, now);
      attempt.finished = true;
      break;
    }
    case 'move':
      if ((payload.area && payload.area !== (player.area || 'plaza')) || player.seat != null) break;
      player.x = coord(payload.x, player.x);
      player.y = coord(payload.y, player.y);
      if (['front', 'back', 'left', 'right'].includes(payload.direction))
        player.direction = payload.direction;
      break;
    case 'enterArea': {
      const area = payload.area;
      if (!['plaza', 'church'].includes(area)) throw Error('장소를 확인해 주세요.');
      if ((player.area || 'plaza') === area) break;
      if (area === 'church') {
        if (state.players.filter((p) => p.area === 'church').length >= CHURCH_CAPACITY)
          throw Error('예배당 30명이 모두 모였어요. 자리가 나면 입장할 수 있어요.');
        player.plazaPosition = { x: player.x, y: player.y };
        player.x = SANCTUARY_ENTRY.x;
        player.y = SANCTUARY_ENTRY.y;
        player.direction = 'back';
      } else {
        player.x = player.plazaPosition?.x ?? 0.34;
        player.y = player.plazaPosition?.y ?? 0.76;
        player.direction = 'front';
      }
      player.area = area;
      player.seat = null;
      player.instrument = null;
      player.emote = '';
      player.emoteUntil = 0;
      break;
    }
    case 'seat': {
      if (player.area !== 'church') throw Error('예배당에서 자리를 골라 주세요.');
      const index = payload.seat;
      if (!Number.isInteger(index) || index < 0 || index >= SANCTUARY_SEATS.length)
        throw Error('자리를 다시 골라 주세요.');
      if (state.players.some((p) => p.id !== playerId && p.area === 'church' && p.seat === index))
        throw Error('다른 친구가 앉은 자리예요.');
      const seat = SANCTUARY_SEATS[index];
      player.seat = index;
      player.x = seat.x;
      player.y = seat.y;
      player.direction = 'back';
      break;
    }
    case 'stand': {
      if (player.area !== 'church' || player.seat == null) break;
      const seat = SANCTUARY_SEATS[player.seat];
      player.x = seat.standX;
      player.y = seat.standY;
      player.seat = null;
      break;
    }
    case 'instrument': {
      if (player.area !== 'church' || !['드럼', '통기타', '베이스', '건반'].includes(payload.name))
        throw Error('예배당의 악기를 골라 주세요.');
      if (player.instrument && now - player.instrument.time < 280) break;
      player.instrument = { name: payload.name, time: now };
      break;
    }
    case 'profile': {
      setAppearance(player, payload);
      const score = state.scores.find((entry) => entry.id === playerId);
      if (score) {
        score.name = player.name;
        score.color = player.color;
      }
      break;
    }
    case 'emote':
      player.emote = cleanText(payload.text, 18);
      player.emoteUntil = now + 3500;
      break;
    case 'chat': {
      const text = cleanText(payload.text, 180);
      if (!text) throw Error('메시지를 입력해 주세요.');
      const last = state.chat.findLast((c) => c.playerId === playerId);
      if (last && now - last.time < 450) throw Error('잠시 뒤 다시 보내 주세요.');
      state.chat.push({ id: makeKey(), playerId, name: player.name, text, time: now });
      state.chat = state.chat.slice(-50);
      break;
    }
    case 'ornament': {
      const type = cleanText(payload.type, 16);
      if (!['star', 'ball', 'heart', 'bell'].includes(type))
        throw Error('트리 장식을 골라 주세요.');
      const hasLocation = payload.x !== undefined || payload.y !== undefined;
      if (hasLocation && !isTreeBranch(payload.x, payload.y))
        throw Error('초록 가지 위에 장식을 달아 주세요.');
      const last = state.ornaments.findLast((o) => o.playerId === playerId);
      if (last && now - last.time < 450) throw Error('잠시 뒤 다시 달아 주세요.');
      state.ornaments.push({
        id: makeKey(),
        type,
        color: color(payload.color, '#D8AB5D'),
        by: player.name,
        playerId,
        time: now,
        ...(hasLocation ? { x: payload.x, y: payload.y } : {}),
      });
      state.ornaments = state.ornaments.slice(-120);
      break;
    }
    case 'start': {
      if (state.hostId !== playerId) throw Error('진행자만 경기를 시작할 수 있어요.');
      if (state.round) throw Error('진행 중인 경기를 먼저 마쳐 주세요.');
      if (!gameIds.includes(payload.gameId)) throw Error('경기를 다시 골라 주세요.');
      const members = state.players.map((p) => p.id);
      const roles = {};
      state.round = {
        id: makeKey(),
        gameId: payload.gameId,
        startedAt: now,
        roles,
        members,
        finished: [],
      };
      break;
    }
    case 'end':
      if (state.hostId !== playerId) throw Error('진행자만 경기를 종료할 수 있어요.');
      state.round = null;
      break;
    case 'publishResults':
      if (state.hostId !== playerId) throw Error('진행자만 최종 순위를 발표할 수 있어요.');
      if (state.round) throw Error('현재 라운드를 마친 후 발표해 주세요.');
      if (!state.scores.length) throw Error('첫 도전을 마치면 순위를 발표할 수 있어요.');
      state.finalResults = {
        time: now,
        scores: state.scores.map(({ id, name, total, rounds }) => ({ id, name, total, rounds })),
      };
      break;
    case 'gameMove': {
      const round = state.round;
      if (!round || payload.id !== round.gameId || !round.members.includes(playerId)) break;
      if (payload.roundId && payload.roundId !== round.id) break;
      if (Number.isSafeInteger(payload.sequence)) {
        if (
          player.gameSequence?.roundId === round.id &&
          payload.sequence <= player.gameSequence.value
        )
          break;
        player.gameSequence = { roundId: round.id, value: payload.sequence };
      }
      player.game = {
        id: round.gameId,
        roundId: round.id,
        role: round.roles[playerId],
        x: coord(payload.x, 0.5),
        y: coord(payload.y, 0.5),
      };
      for (const key of [
        'progress',
        'stage',
        'jump',
        'frame',
        'facing',
        'direction',
        'checkpoint',
        'caught',
        'done',
        'finished',
        'status',
        'targetId',
        'tagged',
        'tag',
      ]) {
        const value = payload[key];
        if (typeof value === 'boolean' || Number.isFinite(value)) player.game[key] = value;
        else if (typeof value === 'string') player.game[key] = cleanText(value, 48);
      }
      break;
    }
    case 'finish': {
      const round = state.round;
      if (
        !round ||
        round.id !== payload.roundId ||
        round.gameId !== payload.gameId ||
        !round.members.includes(playerId)
      )
        throw Error('이 기록은 현재 본경기 점수에 합산할 수 없어요.');
      if (round.finished.includes(playerId)) break;
      validResult(payload);
      updateBestRecord(state, player, payload, round.id, now);
      if (
        round.gameId === 'escape' &&
        round.roles[playerId] === 'soldier' &&
        round.members.includes(payload.taggedPlayerId) &&
        round.roles[payload.taggedPlayerId] === 'family'
      ) {
        (round.tags ||= []).push({ soldier: playerId, family: payload.taggedPlayerId });
      }
      round.finished.push(playerId);
      break;
    }
    default:
      throw Error('지원하지 않는 동작이에요.');
  }
  return state;
}
export function visibleState(state) {
  const now = Date.now();
  return {
    ...state,
    players: state.players.map((p) => ({
      ...p,
      emote: p.emoteUntil > now ? p.emote : '',
      game: state.round && p.game?.roundId === state.round.id ? p.game : null,
    })),
  };
}
