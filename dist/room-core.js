import { normalizeLook } from './character-styles.js';
// Shared rules for the Node server and single-browser rehearsal.
import { SANCTUARY_ENTRY, SANCTUARY_SEATS } from './sanctuary-layout.js';
import { isTreeBranch, TREE_LABELS } from './tree-layout.js';
import { RIBBON_LOCATIONS } from './ribbon-locations.js';
import {
  ACTIVE_GAME_IDS,
  activeTotal,
  arcadeMastery,
  isArcade,
  isBetterRecord,
  recordPoints,
  LEGACY_GAME_IDS,
  gameRulesVersion,
  usesOneButton,
} from './score-rules.js';
export { ACTIVE_GAME_IDS };
export const gameIds = ACTIVE_GAME_IDS;
export const PLAZA_ENTRY = Object.freeze({ x: 0.477, y: 0.575 });
export const CHURCH_CAPACITY = 30;
import { minimumSeconds, needsConfirmation, ROUND_RESULT_GRACE_MS } from './round-policy.js';
export { ROUND_RESULT_GRACE_MS };
export function officialTable(state) {
  const board = { scores: [] };
  for (const entries of Object.values(state.officialResults || {})) {
    for (const item of Object.values(entries)) {
      if (!isArcade(item.gameId)) continue;
      const user = state.players.find((p) => p.id === item.id) || item;
      updateBestRecord(board, user, item, item.roundId, item.at);
    }
  }
  return board.scores;
}
export const CAFE_ENTRY = Object.freeze({ x: 0.5, y: 0.881 });
export const peerLifetime = 45000;
export const sharedActions = ['start', 'end', 'finish', 'chat', 'ornament', 'ribbonCollect'];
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
        .slice(0, max)
        .replace(/[\uD800-\uDFFF]$/u, '')
    : '';
const color = (value, fallback) => (/^#[\da-f]{6}$/i.test(value) ? value : fallback);
const coord = (n, fallback) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : fallback);
export function freshState() {
  return {
    players: [],
    hostId: null,
    round: null,
    chat: [],
    chatPaused: false,
    closed: false,
    ornaments: [],
    scores: [],
    officialResults: {},
    finalResults: null,
    travel: null,
    ribbons: {},
    candles: {},
  };
}

// Equal names never imply equal IDs. Resolve simultaneous joins in the same order on each device.
export function roomName(me, players) {
  const same = players.filter((p) => p.name === me.name);
  if (same.length < 2) return me.name;
  same.sort((a, b) => a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  let rank = same.findIndex((p) => p.id === me.id);
  if (rank < 1) return me.name;
  const taken = new Set(players.map((p) => p.name));
  for (let n = 2; ; n++) {
    const suffix = ' ' + n;
    const candidate = cleanText(me.name, 16 - suffix.length).trimEnd() + suffix;
    if (!taken.has(candidate) && --rank === 0) return candidate;
  }
}
export function setAppearance(player, profile = {}) {
  player.name = cleanText(profile.name, 16) || player.name || '마을 친구';
  Object.assign(player, normalizeLook(profile, player));
}
export function newPlayer(id, profile, now = Date.now()) {
  const { x, y } = PLAZA_ENTRY;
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
  if (!isArcade(payload.gameId)) throw Error('도전 종목을 다시 골라 주세요.');
  const rawScore = recordPoints(payload, payload.gameId);
  const points = arcadeMastery(payload.gameId, rawScore);
  const seconds = Math.round(payload.seconds * 100) / 100;
  const record = {
    score: points,
    seconds,
    roundId: recordId,
    at: now,
    ...(usesOneButton(payload.gameId) &&
    Number.isInteger(payload.rulesVersion) &&
    payload.rulesVersion >= 1 &&
    payload.rulesVersion <= gameRulesVersion(payload.gameId)
      ? { rulesVersion: payload.rulesVersion }
      : {}),
    rawScore,
    ...(!Object.hasOwn(payload, 'rawScore') ? { legacyConverted: true } : {}),
    ...(payload.gameId === 'tower' && payload.floors !== undefined
      ? { floors: payload.floors }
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
  entry.rounds = (entry.rounds || 0) + 1;
  entry.games ||= {};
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
  // The tallest tower may differ from the highest scoring run.
  if (payload.gameId === 'tower' && (previous?.floors != null || record.floors != null)) {
    entry.games.tower = {
      ...entry.games.tower,
      floors: Math.max(previous?.floors || 0, record.floors || 0),
    };
  }
  entry.total = activeTotal(entry.games);
  entry.latest = { gameId: payload.gameId, ...record, improved };
  state.scores.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'ko'));
  return improved;
}
function validResult(payload) {
  if (!isArcade(payload.gameId)) throw Error('도전 종목을 다시 골라 주세요.');
  if (
    payload.floors !== undefined &&
    (payload.gameId !== 'tower' ||
      !Number.isInteger(payload.floors) ||
      payload.floors < 0 ||
      payload.floors > 750 ||
      payload.floors * 100 > payload.rawScore)
  )
    throw Error('선물탑 층수를 확인해 주세요.');
  if (
    !(LEGACY_GAME_IDS.includes(payload.gameId) && !Object.hasOwn(payload, 'rawScore')) &&
    (!Number.isInteger(payload.rawScore) || payload.rawScore > 1000000 || payload.rawScore < 0)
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
  if (
    state.closed &&
    ['start', 'startAttempt', 'finish', 'finishAttempt', 'publishResults', 'hostTravel'].includes(
      type,
    )
  )
    throw Error('이미 마감된 모임이에요. 최종 기록은 그대로 남아요.');
  if (state.round && !isArcade(state.round.gameId)) state.round = null;
  if (
    ['end', 'hostTravel', 'closeEvent'].includes(type) &&
    state.hostId === playerId &&
    (needsConfirmation(state.round, now) || payload.confirmRound) &&
    payload.confirmRound !== state.round?.id
  )
    throw Error('진행 중인 경기와 미제출 기록을 다시 확인해 주세요.');
  switch (type) {
    case 'pauseChat':
      if (state.hostId !== playerId || typeof payload.paused !== 'boolean')
        throw Error('진행자만 대화를 잠시 멈출 수 있어요.');
      state.chatPaused = payload.paused;
      break;
    case 'closeEvent':
      if (state.hostId !== playerId || !state.event) throw Error('진행자만 모임을 마칠 수 있어요.');
      state.closed = true;
      state.round = null;
      state.travel = null;
      break;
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
      if (!['plaza', 'church', 'cafe'].includes(area)) throw Error('장소를 확인해 주세요.');
      if ((player.area || 'plaza') === area) break;
      if ((player.area || 'plaza') === 'plaza') player.plazaPosition = { x: player.x, y: player.y };
      if (area === 'church') {
        if (state.players.filter((p) => p.area === 'church').length >= CHURCH_CAPACITY)
          throw Error('예배당 30명이 모두 모였어요. 자리가 나면 입장할 수 있어요.');
        player.x = SANCTUARY_ENTRY.x;
        player.y = SANCTUARY_ENTRY.y;
        player.direction = 'back';
      } else if (area === 'cafe') {
        player.x = CAFE_ENTRY.x;
        player.y = CAFE_ENTRY.y;
        player.direction = 'back';
      } else {
        player.x = player.plazaPosition?.x ?? PLAZA_ENTRY.x;
        player.y = player.plazaPosition?.y ?? PLAZA_ENTRY.y;
        player.direction = 'front';
      }
      player.area = area;
      player.seat = null;
      player.instrument = null;
      player.emote = '';
      player.emoteUntil = 0;
      break;
    }
    case 'hostTravel': {
      if (state.hostId !== playerId) throw Error('진행자만 모두를 이동시킬 수 있어요.');
      if (!['plaza', 'church', 'cafe'].includes(payload.area))
        throw Error('모일 장소를 골라 주세요.');
      if (payload.area === 'church' && state.players.length > CHURCH_CAPACITY)
        throw Error('예배당은 30명까지 함께 입장할 수 있어요. 광장이나 카페로 모아 주세요.');
      state.travel = {
        id: makeKey(),
        area: payload.area,
        issuedAt: now,
        expiresAt: now + 30000,
        memberIds: Object.fromEntries(state.players.map((p) => [p.id, true])),
      };
      state.round = null;
      for (const member of state.players) {
        applyAction(state, member.id, 'enterArea', { area: payload.area }, now);
        member.travelId = state.travel.id;
        member.game = null;
      }
      break;
    }
    case 'ribbonCollect': {
      const location = RIBBON_LOCATIONS.find((item) => item.id === payload.ribbonId);
      if (!location) throw Error('빨간 리본 쪽지를 다시 확인해 주세요.');
      if (state.ribbons?.[playerId]?.[location.id]) break;
      if (
        player.area !== location.area ||
        Math.hypot(player.x - location.at.x, player.y - location.at.y) > 0.075
      )
        throw Error('빨간 리본 쪽지 가까이 다가가 주세요.');
      ((state.ribbons ||= {})[playerId] ||= {})[location.id] = {
        ownerId: playerId,
        name: cleanText(player.name, 16),
        location: location.id,
        earnedAt: now,
      };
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
      if (state.chatPaused && state.hostId !== playerId)
        throw Error('진행자가 채팅을 잠시 쉬고 있어요.');
      const text = cleanText(payload.text, 160);
      if (!text) throw Error('메시지를 입력해 주세요.');
      const last = state.chat.findLast((c) => c.playerId === playerId);
      if (last && now - last.time < 450) throw Error('잠시 뒤 다시 보내 주세요.');
      state.chat.push({
        id: makeKey(),
        playerId,
        name: player.name,
        area: player.area,
        text,
        time: now,
      });
      state.chat = state.chat.slice(-50);
      break;
    }
    case 'ornament': {
      const type = cleanText(payload.type, 16);
      if (!Object.hasOwn(TREE_LABELS, type)) throw Error('트리 장식을 골라 주세요.');
      const hasLocation = payload.x !== undefined || payload.y !== undefined;
      if (hasLocation && !isTreeBranch(payload.x, payload.y))
        throw Error('초록 가지 위에 장식을 달아 주세요.');
      if(payload.face!==undefined && (!hasLocation || !Number.isInteger(payload.face) || payload.face<0 || payload.face>7))
        throw Error('트리 방향을 다시 골라 주세요.');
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
        ...(payload.face ? {face:payload.face}:{}),
      });
      state.ornaments = state.ornaments.slice(-120);
      break;
    }
    case 'start': {
      if (state.hostId !== playerId) throw Error('진행자만 경기를 시작할 수 있어요.');
      if (state.round && (!state.round.endsAt || now <= state.round.endsAt + ROUND_RESULT_GRACE_MS))
        throw Error('진행 중인 경기를 먼저 마쳐 주세요.');
      if (!gameIds.includes(payload.gameId)) throw Error('경기를 다시 골라 주세요.');
      const timed = payload.durationSeconds !== undefined;
      if (
        timed &&
        (!Number.isInteger(payload.durationSeconds) ||
          payload.durationSeconds < minimumSeconds(payload.gameId) ||
          payload.durationSeconds > 600)
      )
        throw Error(
          '경기 시간은 ' + minimumSeconds(payload.gameId) + '초부터 600초까지 정해 주세요.',
        );
      const members = state.players.map((p) => p.id);
      state.round = {
        id: makeKey(),
        layoutSeed: crypto.getRandomValues(new Uint32Array(1))[0],
        gameId: payload.gameId,
        startedAt: now,
        members,
        finished: [],
        ...(timed
          ? {
              forced: true,
              startsAt: now + 4000,
              endsAt: now + 4000 + payload.durationSeconds * 1000,
              durationSeconds: payload.durationSeconds,
            }
          : {}),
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
      if (!officialTable(state).length) throw Error('공식 경기 기록이 없습니다');
      if (state.finalResults && state.finalResults.edition !== 5)
        state.archivedFinalResults = state.finalResults;
      state.finalResults = {
        edition: 5,
        time: now,
        scores: officialTable(state)
          .filter(hasActiveScore)
          .map(({ id, name, games, rounds }) => ({
            id,
            name,
            total: activeTotal(games),
            rounds,
          }))
          .sort(byScore),
      };
      break;
    case 'gameMove': {
      const round = state.round;
      if (!round || payload.id !== round.gameId || !round.members.includes(playerId)) break;
      if (round.endsAt && (now < round.startsAt || now > round.endsAt)) break;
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
        'done',
        'finished',
        'status',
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
      if (
        round.endsAt &&
        (now < round.startsAt ||
          now > round.endsAt + ROUND_RESULT_GRACE_MS ||
          payload.seconds > Math.min(round.durationSeconds, (now - round.startsAt) / 1000) + 2)
      )
        throw Error('공식 경기의 시작과 제출 시간을 확인해 주세요.');
      validResult(payload);
      if (
        round.endsAt &&
        (!Number.isInteger(payload.rawScore) ||
          payload.rawScore > { tower: 1000000, gifts: 12260, starlight: 17000 }[round.gameId])
      )
        throw Error('공식 기록 범위를 확인해 주세요.');
      updateBestRecord(state, player, payload, round.id, now);
      const { improved, ...receipt } = state.scores.find((s) => s.id === playerId).latest;
      const ledger = (state.officialResults ??= {});
      (ledger[round.id] ??= {})[playerId] = {
        ...receipt,
        id: playerId,
        name: player.name,
        color: player.color,
      };
      round.finished.push(playerId);
      break;
    }
    default:
      throw Error('지원하지 않는 동작이에요.');
  }
  return state;
}
const hasActiveScore = (entry) => gameIds.some((id) => entry.games?.[id]);
const byScore = (a, b) => b.total - a.total || a.name.localeCompare(b.name, 'ko');
export function visibleState(state, now = Date.now()) {
  // Preserve old records in storage. Only current games participate in this
  // edition's rankings and published snapshots.
  const round = isArcade(state.round?.gameId) ? state.round : null;
  return {
    ...(state.event ? { event: state.event } : {}),
    hostId: state.hostId,
    travel: state.travel || null,
    round,
    chat: state.chat,
    chatPaused: !!state.chatPaused,
    closed: !!state.closed,
    ornaments: state.ornaments,

    ribbons: state.ribbons || {},
    officialScores: officialTable(state),
    finalResults: state.finalResults?.edition === 5 ? state.finalResults : null,
    serverNow: now,
    scores: state.scores
      .filter(hasActiveScore)
      .map((entry) => ({
        ...entry,
        games: Object.fromEntries(Object.entries(entry.games).filter(([id]) => isArcade(id))),
        latest: isArcade(entry.latest?.gameId) ? entry.latest : null,
        total: activeTotal(entry.games),
      }))
      .sort(byScore),
    players: state.players.map((p) => ({
      ...p,
      attempt: isArcade(p.attempt?.gameId) ? p.attempt : null,
      emote: p.emoteUntil > now ? p.emote : '',
      game: round && p.game?.roundId === round.id ? p.game : null,
    })),
  };
}
