// Shared rules for the Node server and single-browser rehearsal.
import { SANCTUARY_ENTRY, SANCTUARY_SEATS } from './sanctuary-layout.js';
import { reduceParty, validatePartySnapshot } from './party-model.js';
import { applyNativityAction } from './nativity-model.js';
import { isTreeBranch } from './tree-layout.js';
import { RIBBON_LOCATIONS } from './ribbon-locations.js';
import {
  arcadeMastery,
  isArcade,
  isBetterRecord,
  recordPoints,
  LEGACY_GAME_IDS,
  gameRulesVersion,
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
export const ROUND_RESULT_GRACE_MS = 15000;
export const CAFE_ENTRY = Object.freeze({ x: 0.5, y: 0.881 });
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
    travel: null,
    ribbons: {},
    party: null,
    partyMembers: {},
    partyResults: {},
    quests: {},
    questPlayers: {},
    questLeaders: {},
  };
}

// Realtime Database omits empty objects/arrays. Restore reducer collections
// before a saved board is read or reduced, without trusting arbitrary input.
export function hydrateParty(value) {
  if (!value) return null;
  const party = structuredClone(value);
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(party.id || '')) throw Error('행사 식별자를 확인해 주세요.');
  const list = (item) => (Array.isArray(item) ? item : Object.values(item || {}));
  party.teams = list(party.teams).map((team) => ({
    ...team,
    items: list(team.items),
    members: list(team.members),
  }));
  for (const key of ['deck', 'history', 'recentActions']) party[key] = list(party[key]);
  if (party.roll) party.roll.values = list(party.roll.values);
  if (party.mini) {
    party.mini.results ||= {};
    party.mini.representatives ||= {};
    if (party.mini.awards) party.mini.awards = list(party.mini.awards);
  }
  party.teamIds = Object.fromEntries(party.teams.map((team) => [team.id, true]));
  return validatePartySnapshot(party);
}
export function canJoinQuest(state, playerId, teamId) {
  if (teamId === 'shared') return true;
  if (!state.party?.teams.some((team) => team.id === teamId)) return false;
  const membership = state.partyMembers?.[playerId];
  return (
    state.hostId === playerId ||
    (membership?.teamId === teamId && membership.partyId === state.party.id)
  );
}
function refreshQuestLeaders(state) {
  const candidates = state.players.filter((p) => {
    const position = state.questPlayers?.[p.id];
    return position && canJoinQuest(state, p.id, position.teamId);
  });
  for (const { id } of candidates) {
    const teamId = state.questPlayers[id].teamId;
    const leaderId = state.questLeaders?.[teamId];
    if (!candidates.some((p) => p.id === leaderId && state.questPlayers[p.id].teamId === teamId))
      (state.questLeaders ||= {})[teamId] = id;
  }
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
export function identifyHost(state, repairQuests = true) {
  state.players.sort((a, b) => a.joinedAt - b.joinedAt || a.id.localeCompare(b.id));
  state.hostId = state.event
    ? (state.players.find((p) => p.id === state.event.creatorId)?.id ?? null)
    : (state.players[0]?.id ?? null);
  if (repairQuests) refreshQuestLeaders(state);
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
    payload.rulesVersion <= gameRulesVersion(payload.gameId)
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
  entry.total = Object.entries(entry.games).reduce(
    (sum, [gameId, game]) => sum + (gameId === 'verse' ? 0 : game.score),
    0,
  );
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
    case 'party': {
      if (state.hostId !== playerId) throw Error('진행자만 썰매 대항전을 진행할 수 있어요.');
      if (!payload.action || typeof payload.action.type !== 'string')
        throw Error('행사 동작을 확인해 주세요.');
      const previousId = state.party?.id;
      state.party = hydrateParty(reduceParty(hydrateParty(state.party), payload.action, now));
      if (previousId !== state.party.id) {
        state.partyMembers = {};
        state.partyResults = {};
        for (const key of Object.keys(state.quests || {}))
          if (key !== 'shared') delete state.quests[key];
        for (const key of Object.keys(state.questLeaders || {}))
          if (key !== 'shared') delete state.questLeaders[key];
        for (const key of Object.keys(state.questPlayers || {}))
          if (state.questPlayers[key].teamId !== 'shared') delete state.questPlayers[key];
      }
      break;
    }
    case 'partyJoin': {
      const party = state.party;
      if (!party?.teams.some((team) => team.id === payload.teamId))
        throw Error('현재 행사에 있는 팀을 골라 주세요.');
      const previous = state.partyMembers?.[playerId];
      if (
        party.phase === 'mini-playing' &&
        previous?.partyId === party.id &&
        previous.teamId !== payload.teamId
      )
        throw Error('미니게임 중에는 팀을 바꿀 수 없어요.');
      if (party.phase === 'mini-playing' && previous?.partyId !== party.id)
        throw Error('현재 미니게임이 끝난 뒤 팀에 합류해 주세요.');
      if (previous?.partyId === party.id && previous.teamId === payload.teamId) break;
      (state.partyMembers ||= {})[playerId] = {
        teamId: payload.teamId,
        partyId: party.id,
        joinedAt: now,
      };
      break;
    }
    case 'partyResult': {
      const party = state.party,
        member = state.partyMembers?.[playerId];
      if (
        !party ||
        party.id !== payload.partyId ||
        party.mini?.id !== payload.miniId ||
        party.mini.gameId !== payload.gameId
      )
        throw Error('현재 미니게임의 결과만 제출할 수 있어요.');
      if (member?.partyId !== party.id || member.teamId !== payload.teamId)
        throw Error('내가 참가한 팀의 기록만 제출할 수 있어요.');
      if (
        !Number.isFinite(payload.rawScore) ||
        payload.rawScore < (payload.gameId === 'snowball' ? -100000 : 0) ||
        payload.rawScore > 1000000 ||
        !Number.isFinite(payload.seconds) ||
        payload.seconds < 0 ||
        payload.seconds > 3600
      )
        throw Error('팀의 점수와 시간을 확인해 주세요.');
      const result = {
        partyId: party.id,
        miniId: party.mini.id,
        gameId: party.mini.gameId,
        teamId: member.teamId,
        playerId,
        rawScore: Math.round(payload.rawScore),
        seconds: Math.round(payload.seconds * 100) / 100,
      };
      const existing = state.partyResults?.[payload.miniId]?.[member.teamId];
      if (existing) {
        if (
          existing.playerId === playerId &&
          existing.rawScore === result.rawScore &&
          existing.seconds === result.seconds
        )
          break;
        throw Error('이 팀은 이미 기록을 제출했어요. 진행자에게 확인해 주세요.');
      }
      if (party.phase !== 'mini-playing' || party.pausedAt)
        throw Error('열린 미니게임에서만 결과를 제출할 수 있어요.');
      ((state.partyResults ||= {})[payload.miniId] ||= {})[member.teamId] = result;
      break;
    }
    case 'questMove': {
      const { teamId, x, y } = payload;
      if (!canJoinQuest(state, playerId, teamId))
        throw Error('참가한 팀의 말씀 모험에 입장해 주세요.');
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 22 || x > 2378 || y < 26 || y > 1298)
        throw Error('모험 지도의 위치를 확인해 주세요.');
      if (!['front', 'back', 'left', 'right'].includes(payload.direction))
        throw Error('바라보는 방향을 확인해 주세요.');
      (state.questPlayers ||= {})[playerId] = {
        teamId,
        x,
        y,
        direction: payload.direction,
        walking: payload.walking === true,
        updatedAt: now,
      };
      refreshQuestLeaders(state);
      break;
    }
    case 'questLeave':
      if (state.questPlayers) delete state.questPlayers[playerId];
      refreshQuestLeaders(state);
      break;
    case 'quest': {
      const { teamId, action } = payload;
      if (!canJoinQuest(state, playerId, teamId))
        throw Error('참가한 팀의 말씀 퍼즐만 진행할 수 있어요.');
      const position = state.questPlayers?.[playerId];
      if (!position || position.teamId !== teamId) throw Error('모험 지도에 먼저 입장해 주세요.');
      refreshQuestLeaders(state);
      const canLead = state.hostId === playerId || state.questLeaders[teamId] === playerId;
      (state.quests ||= {})[teamId] = applyNativityAction(state.quests?.[teamId], action, {
        position,
        canLead,
      });
      break;
    }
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
      state.questPlayers = {};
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
      const ticketId = playerId + ':' + location.id;
      ((state.ribbons ||= {})[playerId] ||= {})[location.id] = {
        ticketId,
        ownerId: playerId,
        name: cleanText(player.name, 16),
        number: ticketId,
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
      if (state.round && (!state.round.endsAt || now <= state.round.endsAt + ROUND_RESULT_GRACE_MS))
        throw Error('진행 중인 경기를 먼저 마쳐 주세요.');
      if (!gameIds.includes(payload.gameId)) throw Error('경기를 다시 골라 주세요.');
      const timed = payload.durationSeconds !== undefined;
      if (
        timed &&
        (!Number.isInteger(payload.durationSeconds) ||
          payload.durationSeconds < 15 ||
          payload.durationSeconds > 600)
      )
        throw Error('경기 시간은 15초부터 600초까지 정해 주세요.');
      if (timed && payload.gameId === 'verse')
        throw Error('말씀 여정은 시간제 경쟁 종목이 아니에요.');
      const members = state.players.map((p) => p.id);
      const roles = {};
      state.round = {
        id: makeKey(),
        gameId: payload.gameId,
        startedAt: now,
        roles,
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
      if (!state.scores.length) throw Error('첫 도전을 마치면 순위를 발표할 수 있어요.');
      state.finalResults = {
        time: now,
        scores: state.scores.map(({ id, name, games, rounds }) => ({
          id,
          name,
          total: Object.entries(games || {}).reduce(
            (sum, [gameId, game]) => sum + (gameId === 'verse' ? 0 : game.score),
            0,
          ),
          rounds,
        })),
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
      if (
        round.endsAt &&
        (now < round.startsAt ||
          now > round.endsAt + ROUND_RESULT_GRACE_MS ||
          payload.seconds > round.durationSeconds + 2)
      )
        throw Error('공식 경기의 시작과 제출 시간을 확인해 주세요.');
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
export function visibleState(state, now = Date.now()) {
  return {
    ...state,
    serverNow: now,
    scores: state.scores
      .map((entry) => ({
        ...entry,
        total: Object.entries(entry.games || {}).reduce(
          (sum, [gameId, game]) => sum + (gameId === 'verse' ? 0 : game.score),
          0,
        ),
      }))
      .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'ko')),
    questPlayers: Object.fromEntries(
      Object.entries(state.questPlayers || {}).filter(
        ([id, position]) =>
          state.players.some((p) => p.id === id) && canJoinQuest(state, id, position.teamId),
      ),
    ),
    players: state.players.map((p) => ({
      ...p,
      emote: p.emoteUntil > now ? p.emote : '',
      game: state.round && p.game?.roundId === state.round.id ? p.game : null,
    })),
  };
}
