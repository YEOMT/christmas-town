import { rewardKind } from './journey-tiles.js';
import { ARCADE_SCORE_TARGETS, gameRulesVersion } from './score-rules.js';
import { normalizeLook } from './character-styles.js';
export const TEAM_COLORS = ['#ea6560', '#46b492', '#6796eb', '#e2a535'];
export const TEAM_NAMES = ['호랑가시', '솔방울', '눈꽃', '금빛별'];
const targets = { ...ARCADE_SCORE_TARGETS, ski: 2000, bowling: 24, reaction: 1000 };
const maxRaw = {
  starlight: 17000,
  tower: 1000000,
  gifts: 12260,
  ski: 5000,
  bowling: 24,
  reaction: 1500,
};
export const GAMES4 = [
  ['starlight', '별빛 날리기', 55, '각도를 고르고, 힘이 찰 때 한 번 더 눌러요.', 'star'],
  ['tower', '선물탑 쌓기', 85, '상자가 포개질 때 눌러요.', 'gift'],
  ['ski', '눈길 스키', 40, '누르면 방향이 바뀌어요.', 'mountain-snow'],
  ['reaction', '번개 두더지', 9, '나타나면 한 번!', 'zap'],
  ['gifts', '예물 뽑기', 75, '방향키로 조준하고 집게를 내려요.', 'gem'],
  ['bowling', '스노우 볼링', 75, '한 번 눌러 조준하고 한 번 더 눌러 굴려요.', 'circle-dot'],
].map(([id, name, seconds, tip, icon]) => ({
  id,
  name,
  seconds,
  tip,
  icon,
  version: gameRulesVersion(id) || 1,
  target: targets[id],
  max: maxRaw[id],
}));
const key = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
const uint = () => crypto.getRandomValues(new Uint32Array(1))[0];
function pick(n) {
  let k;
  do {
    k = uint();
  } while (k >= Math.floor(2 ** 32 / n) * n);
  return k % n;
}
const check = (ok, msg = '지금은 이 동작을 할 수 없어요.') => {
  if (!ok) throw Error(msg);
};
export function normalizeGame(rule, value, status = 'ok') {
  check(
    rule && Number.isInteger(value) && value >= 0 && value <= rule.max,
    '유효한 기록이 아니에요.',
  );
  if (status !== 'ok') return 0;
  if (rule.id === 'reaction')
    return Math.max(0, Math.min(100, ((1000 - Math.round(value / 25) * 25) * 100) / 850));
  return Math.min(100, (value * 100) / rule.target);
}
function rank(rows) {
  rows.sort((a, b) => b.points - a.points);
  return rows.map((p, i) => ({
    ...p,
    rank: 1 + rows.findIndex((q) => Math.abs(p.points - q.points) < 1e-8),
  }));
}
export function standings4(s) {
  const teamRows = s.teams.map(({ id, name, color }) => ({
    id,
    name,
    color,
    points: 0,
    names: Object.values(s.participants)
      .filter((p) => p.team === id)
      .map((p) => p.name),
  }));
  const people = Object.fromEntries(
    Object.entries(s.participants).map(([uid, p]) => [
      uid,
      { id: uid, name: p.name, team: p.team, points: 0 },
    ]),
  );
  for (const r of s.ledger) {
    if (r.void) continue;
    for (const team of teamRows) {
      const ids = Object.keys(r.roster).filter((u) => r.roster[u] === team.id);
      if (!ids.length) continue;
      for (const id of ids) {
        const score = r.individual[id].quiz + r.individual[id].game;
        people[id].points += score;
        team.points += score / ids.length;
      }
      team.points += r.paths[team.id]?.reward || 0;
    }
  }
  return {
    teams: rank(teamRows.filter((t) => t.names.length)),
    people: rank(Object.values(people)),
  };
}
export function createParty(
  players,
  assignments,
  bank,
  { sample = true, quizSeconds = 25, solo = false, gated = false } = {},
) {
  check([12, 18].includes(bank.length));
  check([15, 25, 40].includes(quizSeconds));
  const teams = TEAM_NAMES.map((name, i) => ({ id: 't' + i, name, color: TEAM_COLORS[i] }));
  const participants = {};
  for (const p of players) {
    const team = assignments[p.id];
    if (teams.some((t) => t.id === team))
      participants[p.id] = { name: p.name, look: normalizeLook(p), team };
  }
  check(gated || Object.keys(participants).length, '참가자를 한 명 이상 선택해 주세요.');
  return {
    sessionId: key(),
    phaseId: key(),
    spectators: players.filter((p) => !participants[p.id]).map((p) => p.id),
    revision: 1,
    phase: gated ? 'lobby' : 'prologue',
    verseId: 0,
    round: 0,
    paused: false,
    teams,
    participants,
    ledger: [],
    audit: [],
    config: { per: bank.length / 6, sample, quizSeconds, solo, gated, games: GAMES4, edition: 4 },
    roster: {},
    paths: {},
    attempts: {},
    startsAt: 0,
    endsAt: 0,
  };
}
function change(s, phase) {
  s.phase = phase;
  s.phaseId = key();
  s.startsAt = s.endsAt = 0;
  s.paused = false;
  delete s.pausedAt;
}
function addNew(s, players, hostId) {
  const counts = s.teams.map(
    (t) => Object.values(s.participants).filter((p) => p.team === t.id).length,
  );
  for (const p of players) {
    if (p.id === hostId || s.spectators.includes(p.id) || s.participants[p.id]) continue;
    const i = counts.indexOf(Math.min(...counts));
    s.participants[p.id] = { name: p.name, look: normalizeLook(p), team: 't' + i };
    counts[i]++;
  }
}
export const members = (s, t) => Object.keys(s.roster).filter((id) => s.roster[id] === t);
function era(s, players, hostId) {
  addNew(s, players, hostId);
  s.round++;
  s.roundId = key();
  s.verseId = s.round + (s.round === 6 ? 1 : 0);
  s.roster = Object.fromEntries(Object.entries(s.participants).map(([id, p]) => [id, p.team]));
  s.paths = {};
  s.attempts = {};
  s.quiz = [];
  s.index = 0;
  s.gameId = s.config.games[s.round - 1].id;
  s.rulesVersion = s.config.games[s.round - 1].version;
  change(s, 'verse');
}
function ask(s, bank, now) {
  const { prompt, choices } = bank[(s.round - 1) * s.config.per + s.index];
  change(s, 'quiz');
  s.question = { prompt, choices };
  s.startsAt = now;
  s.endsAt = now + s.config.quizSeconds * 1000;
}
function board(s, players, now) {
  change(s, 'board');
  s.startsAt = now;
  for (const { id } of s.teams) {
    const ids = members(s, id);
    if (!ids.length) continue;
    const online = ids.filter((u) => players.some((p) => p.id === u));
    const pool = online.length ? online : ids;
    const last = s.ledger.at(-1)?.paths[id]?.rep;
    s.paths[id] = { rep: pool[(pool.indexOf(last) + 1) % pool.length], since: now };
  }
}
export const routeNodes = (die) => (die === 6 ? [6] : [die, 12 - die]);
export function pendingAction(path) {
  return !path.die ? 'rolls' : !path.node ? 'routes' : path.reward == null ? 'boxes' : null;
}
export function boardPending(s, inputs) {
  return Object.values(s.paths).some((p) => inputs[pendingAction(p)]?.[p.rep]);
}
function acceptBoard(s, inputs, proxy, now) {
  let changed = false;
  for (const [id, p] of Object.entries(s.paths)) {
    const type = pendingAction(p);
    if (!type) continue;
    const request = inputs[type]?.[p.rep];
    if (!request && !(proxy === id && now >= p.since + 10000)) continue;
    if (!request) (p.proxy ??= []).push(type);
    if (type === 'rolls') {
      p.die = pick(6) + 1;
      p.rollId = s.phaseId + '-' + id;
      if (p.die === 6) p.node = 6;
    } else if (type === 'routes') {
      const dest = request?.node ?? p.die;
      check(routeNodes(p.die).includes(dest));
      p.node = dest;
    } else {
      const box = request?.box ?? 0;
      check([0, 1, 2].includes(box));
      p.box = box;
      p.reward = 6 * (1 + pick(3));
    }
    if (p.node && p.reward == null) {
      const reward = { star: 10, bell: 12, gold: 20 }[rewardKind(s.round, p.node)];
      if (reward) p.reward = reward;
    }
    p.since = now;
    changed = true;
  }
  check(changed, '아직 대표가 선택할 시간이에요.');
}
export function beginGame(s, now) {
  change(s, 'game');
  s.startsAt = now + 4000;
  s.endsAt = s.startsAt + s.config.games[s.round - 1].seconds * 1000;
  s.attempts = Object.fromEntries(Object.keys(s.roster).map((u) => [u, key()]));
  s.seed = uint();
}
function scoreRound(s, inputs) {
  const rule = s.config.games[s.round - 1],
    individual = {};
  for (const id of Object.keys(s.roster)) {
    const quiz = (40 * s.quiz.filter((q) => q.answers[id] === q.correct).length) / s.config.per;
    let v = inputs.results?.[id];
    if (v) {
      check(
        v.attemptId === s.attempts[id] &&
          v.gameId === s.gameId &&
          v.rulesVersion === rule.version &&
          ['early', 'miss', 'ok', 'technical'].includes(v.status),
      );
    } else v = { rawScore: 0, status: 'missing' };
    individual[id] = { quiz, game: normalizeGame(rule, v.rawScore, v.status) * 0.4, result: v };
  }
  return {
    round: s.round,
    roundId: s.roundId,
    gameId: s.gameId,
    rulesVersion: s.rulesVersion,
    roster: s.roster,
    quiz: s.quiz,
    paths: s.paths,
    individual,
    seed: s.seed ?? 0,
  };
}
export function advance(state, cmd, { now, bank, inputs = {}, players, hostId }) {
  const s = structuredClone(state);
  const phase = s.phase;
  const audit = (action) =>
    s.audit.push({ at: now, by: hostId, phaseId: s.phaseId, round: s.round, action });
  check(phase !== 'closed');
  s.revision++;
  if (cmd.type === 'pause') {
    check(!s.paused && phase !== 'awards');
    s.paused = true;
    s.pausedAt = now;
    audit('진행 일시정지');
    return s;
  }
  if (cmd.type === 'resume') {
    check(s.paused);
    if (phase === 'quiz') s.endsAt += now - s.pausedAt;
    s.paused = false;
    delete s.pausedAt;
    audit('진행 재개');
    return s;
  }
  if (cmd.type === 'abort') {
    change(s, 'closed');
    audit('진행 중단');
    return s;
  }
  check(!s.paused, '먼저 진행을 재개해 주세요.');
  if (phase === 'board' && cmd.type === 'process') {
    acceptBoard(s, inputs, cmd.team, now);
    return s;
  }
  if (phase === 'board' && cmd.type === 'rep') {
    const p = s.paths[cmd.team];
    check(
      p &&
        pendingAction(p) &&
        s.roster[cmd.id] === cmd.team &&
        players.some((v) => v.id === cmd.id) &&
        !boardPending(s, inputs),
    );
    audit('대표 교체 ' + cmd.team + ' ' + p.rep + ' → ' + cmd.id);
    p.rep = cmd.id;
    p.since = now;
    return s;
  }
  if (phase === 'result' && cmd.type === 'void') {
    const row = s.ledger.at(-1);
    check(!row.void);
    row.void = true;
    audit('기술 장애로 이번 라운드 전체 무효');
    return s;
  }
  if (phase === 'result' && cmd.type === 'rematch') {
    check(!s.ledger.at(-1).void);
    const old = s.ledger.pop();
    audit('기술 장애로 전원 재경기');
    s.audit.at(-1).invalidated = old.individual;
    change(s, 'ready');
    s.attempts = {};
    return s;
  }
  check(cmd.type === 'next' || cmd.type === 'skip');
  if (cmd.type === 'skip') audit('단계 건너뛰기 · ' + phase);
  switch (phase) {
    case 'lobby': {
      // Only players who entered the hall are included. The PC stays on the shared stage.
      const present = players.filter((v) => v.id !== hostId);
      check(present.length > 0, '첫 참가자를 기다리고 있어요.');
      check(
        present.every((v) => s.teams.some((t) => t.id === cmd.teams?.[v.id])),
        '팀을 확인해 주세요.',
      );
      s.participants = Object.fromEntries(
        present.map((v) => [
          v.id,
          {
            name: v.name,
            look: normalizeLook(v),
            team: cmd.teams[v.id],
          },
        ]),
      );
      s.spectators = [hostId];
      change(s, 'prologue');
      break;
    }
    case 'prologue':
      era(s, players, hostId);
      break;
    case 'verse':
      if (s.verseId === 5) {
        s.verseId++;
        change(s, 'verse');
      } else ask(s, bank, now);
      break;
    case 'quiz': {
      const q = bank[(s.round - 1) * s.config.per + s.index];
      const answers = {};
      for (const uid of Object.keys(s.roster)) {
        const v = inputs.answers?.[uid]?.answer;
        if (Number.isInteger(v) && v >= 0 && v < q.choices.length) answers[uid] = v;
      }
      s.quiz.push({ correct: q.answer, answers });
      change(s, 'reveal');
      break;
    }
    case 'reveal':
      delete s.question;
      if (++s.index < s.config.per) ask(s, bank, now);
      else board(s, players, now);
      break;
    case 'board':
      check(
        cmd.type === 'skip' || !Object.values(s.paths).some((p) => pendingAction(p)),
        '대표의 선택을 기다려 주세요.',
      );
      change(s, 'ready');
      break;
    case 'ready':
      if (cmd.type !== 'skip') {
        s.readyIds = Object.keys(inputs.ready || {});
        beginGame(s, now);
        break;
      }
      s.ledger.push(scoreRound(s, {}));
      change(s, 'result');
      break;
    case 'game':
      check(
        cmd.type === 'skip' ||
          now > s.endsAt + 15000 ||
          Object.keys(s.roster).every((id) => inputs.results?.[id]),
        '아직 들어오지 않은 기록이 있어요.',
      );
      s.ledger.push(scoreRound(s, inputs));
      change(s, 'result');
      break;
    case 'result':
      if (s.round === 6) {
        change(s, 'epilogue');
        s.verseId = 8;
      } else era(s, players, hostId);
      break;
    case 'epilogue':
      s.finalResults = standings4(s);
      change(s, 'awards');
      break;
    case 'awards':
      change(s, 'closed');
      break;
    default:
      throw Error('진행 상태를 다시 확인해 주세요.');
  }
  return s;
}
