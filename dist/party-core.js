import {
  CHAPTERS,
  closingSteps,
  afterAnswer,
  isFollowUp,
  currentScene,
} from './journey-readings.js';
import {
  canChoose,
  resolveBoard,
  book,
  boardDelta,
  recoverScores,
  balances,
} from './journey-tiles.js';
import { ARCADE_SCORE_TARGETS, gameRulesVersion } from './score-rules.js';
import { normalizeLook } from './character-styles.js';
export const TEAM_COLORS = ['#ea6560', '#46b492', '#6796eb', '#e2a535'];
export const TEAM_NAMES = ['호랑가시', '솔방울', '눈꽃', '금빛별'];
const targets = { ...ARCADE_SCORE_TARGETS, ski: 2000, bowling: 12, reaction: 1000 };
const maxRaw = {
  starlight: 17000,
  tower: 1000000,
  gifts: 12260,
  ski: 5000,
  bowling: 12,
  reaction: 1500,
};
export const GAMES4 = [
  ['reaction', '번개 두더지', 9, '나타나면 한 번!', 'zap'],
  ['ski', '눈길 스키', 40, '누르면 방향이 바뀌어요.', 'mountain-snow'],
  ['bowling', '펭귄 볼링', 75, '회전, 방향, 힘을 차례로 눌러요.', 'circle-dot'],
  ['starlight', '별빛 날리기', 55, '각도를 고르고, 힘이 찰 때 한 번 더 눌러요.', 'star'],
  ['gifts', '예물 뽑기', 75, '방향키로 조준하고 집게를 내려요.', 'gem'],
  ['tower', '선물탑 쌓기', 85, '상자가 포개질 때 눌러요.', 'gift'],
].map(([id, name, seconds, tip, icon]) => ({
  id,
  name,
  seconds,
  tip,
  icon,
  version: ['bowling', 'ski'].includes(id) ? 2 : gameRulesVersion(id) || 1,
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
  const totals = s.scoreEvents ? balances(s) : null;
  const teamRows = s.teams.map(({ id, name, color }) => ({
    id,
    name,
    color,
    points: totals?.[id] ?? 0,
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
        people[successor(s, id)].points += score;
        if (!totals) team.points += score / ids.length;
      }
      if (!totals) team.points += r.paths[team.id]?.reward || 0;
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
  check(
    bank.length === 20 &&
      bank.every(
        (q, i) =>
          q.round === 1 + Math.floor(i / 4) &&
          q.choices.length === 4 &&
          Number.isInteger(q.answer) &&
          q.answer >= 0 &&
          q.answer < 4,
      ),
  );
  check([15, 25, 40].includes(quizSeconds));
  const teams = TEAM_NAMES.map((name, i) => ({
    id: 't' + i,
    name,
    score: 0,
    position: 0,
    distance: 0,
    laps: 0,
    shieldCharges: 0,
    shortcutReady: false,
    rollCount: 0,
    color: TEAM_COLORS[i],
  }));
  const participants = {};
  for (const p of players) {
    const team = assignments[p.id];
    if (teams.some((t) => t.id === team))
      participants[p.id] = { name: p.name, look: normalizeLook(p), team };
  }
  check(gated || Object.keys(participants).length, '참가자를 한 명 이상 선택해 주세요.');
  const s = {
    sessionId: key(),
    phaseId: key(),
    spectators: players.filter((p) => !participants[p.id]).map((p) => p.id),
    revision: 1,
    phase: gated ? 'lobby' : 'prologue',
    stageKind: 'chapter',
    chapter: 0,
    sceneIndex: 0,
    sceneVersion: 404,
    closingStep: null,
    round: 0,
    paused: false,
    teams,
    participants,
    ledger: [],
    scoreEvents: [],
    boardTurnIndex: 0,
    boardTurnId: null,
    audit: [],
    config: {
      per: 4,
      chapterCount: 5,
      quizCount: 20,
      chapterGameIds: GAMES4.slice(0, 5).map((g) => g.id),
      bonusGameId: 'tower',
      sample,
      quizSeconds,
      solo,
      gated,
      games: GAMES4,
      edition: 404,
    },
    roster: {},
    paths: {},
    attempts: {},
    startsAt: 0,
    endsAt: 0,
  };
  if (!gated) era(s, players, null);
  return s;
}
export function activeGame(s) {
  return s.config.games.find(
    (g) =>
      g.id ===
      (s.stageKind === 'bonus' ? s.config.bonusGameId : s.config.chapterGameIds[s.round - 1]),
  );
}
function bonus(s, players, hostId) {
  addNew(s, players, hostId);
  s.stageKind = 'bonus';
  s.roundId = key();
  s.boardTurnIndex = 0;
  s.boardTurnId = null;
  s.attempts = {};
  s.readyIds = [];
  s.roster = Object.fromEntries(Object.entries(s.participants).map(([id, p]) => [id, p.team]));
  s.gameId = activeGame(s).id;
  s.rulesVersion = activeGame(s).version;
  delete s.seed;
  change(s, 'ready');
}
function change(s, phase) {
  s.phase = phase;
  s.phaseId = key();
  s.startsAt = s.endsAt = 0;
  s.paused = false;
  delete s.pausedAt;
  delete s.quizPauses;
}
// Keep historical receipts and scores under their original UID. Only the next
// roster changes. Resolve archived IDs to their current owner for standings.
export function successor(s, id) {
  return s.retired?.[id] ?? id;
}
function addNew(s, players, hostId) {
  for (const { from, to, name, look } of s.transfers || []) {
    const { team } = s.participants[from];
    s.participants[to] = { team, name, look };
    delete s.participants[from];
    (s.retired ??= {})[from] = to;
    for (const old of Object.keys(s.retired)) if (s.retired[old] === from) s.retired[old] = to;
  }
  delete s.transfers;
  const counts = s.teams.map(
    (t) => Object.values(s.participants).filter((p) => p.team === t.id).length,
  );
  for (const p of players) {
    if (s.retired?.[p.id] || p.id === hostId || s.spectators.includes(p.id) || s.participants[p.id])
      continue;
    const reserved = s.reserved?.[p.id];
    const i = /^t[0-3]$/.test(reserved) ? Number(reserved[1]) : counts.indexOf(Math.min(...counts));
    if (reserved) delete s.reserved[p.id];
    s.participants[p.id] = { name: p.name, look: normalizeLook(p), team: 't' + i };
    counts[i]++;
  }
}
export const members = (s, t) => Object.keys(s.roster).filter((id) => s.roster[id] === t);
function era(s, players, hostId) {
  addNew(s, players, hostId);
  s.round++;
  s.roundId = key();
  s.boardTurnIndex = 0;
  s.boardTurnId = null;
  s.turns = [];
  s.review = false;
  for (const t of s.teams) t.rollCount = 0;
  s.departure = s.teams.map(({ distance, position, laps, shieldCharges, shortcutReady }) => ({
    distance,
    position,
    laps,
    shieldCharges,
    shortcutReady,
  }));
  s.chapter = s.round;
  s.sceneIndex = 0;
  s.roster = Object.fromEntries(Object.entries(s.participants).map(([id, p]) => [id, p.team]));
  s.paths = {};
  s.attempts = {};
  s.quiz = [];
  s.quizPoints = {};
  s.index = 0;
  s.gameId = activeGame(s).id;
  s.rulesVersion = activeGame(s).version;
  change(s, s.round === 1 ? 'prologue' : 'verse');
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
  check(s.boardTurnIndex === 0);
  s.boardTurnIndex = 1;
  s.boardTurnId = s.phaseId;
  s.paths = {};
  for (const { id, position } of s.teams) {
    const ids = members(s, id).sort();
    if (!ids.length) continue;
    const online = ids.filter((u) => players.some((p) => p.id === u));
    const pool = online.length ? online : ids;
    const last = s.ledger.at(-1)?.paths[id]?.rep;
    const pivot = (ids.indexOf(successor(s, last)) + 1) % ids.length;
    const rep = ids
      .slice(pivot)
      .concat(ids.slice(0, pivot))
      .find((u) => pool.includes(u));
    s.paths[id] = {
      turnId: s.boardTurnId,
      from: position,
      rep,
      since: now,
    };
  }
}
export const routeNodes = (die, from = 0) => [(from + die) % 20];
export function pendingAction(p) {
  return !p.die ? 'rolls' : p.awaitBox ? 'boxes' : null;
}
export function boardPending(s, inputs) {
  return Object.values(s.paths).some((p) => inputs[pendingAction(p)]?.[p.rep]);
}
function acceptBoard(s, inputs, proxy, now, force = false, route = 'normal') {
  let changed = false;
  for (const [id, p] of Object.entries(s.paths)) {
    const type = pendingAction(p);
    if (!type) continue;
    const request = inputs[type]?.[p.rep];
    if (!request && !force && !(proxy === id && now >= p.since + 10000)) continue;
    let value = request;
    if (!value) {
      (p.proxy ??= []).push(type);
      const choice = canChoose(s.teams.find((t) => t.id === id));
      value =
        type === 'boxes'
          ? { box: 0 }
          : choice
            ? { ok: true, route: force ? 'normal' : route }
            : { ok: true };
      s.audit.push({
        at: now,
        phaseId: s.phaseId,
        round: s.round,
        action: '대리 진행 ' + id + ' ' + (value.route || type),
      });
    }
    resolveBoard(s, id, value, now, pick);
    p.since = now;
    changed = true;
  }
  check(changed, '아직 대표가 선택할 시간이에요.');
}
// A legacy receipt without a server timestamp earns base credit only.
export function speedBonus(s, receivedAt) {
  if (!Number.isFinite(receivedAt) || receivedAt < s.startsAt || receivedAt > s.endsAt) return 0;
  let elapsed = receivedAt - s.startsAt;
  for (const [from, to] of s.quizPauses || [])
    elapsed -= Math.max(0, Math.min(receivedAt, to) - from);
  return Math.round(5 * (1 - Math.min(1, Math.max(0, elapsed) / (1000 * s.config.quizSeconds))));
}
function quizCredit(s, q, now) {
  for (const { id } of s.teams) {
    const ids = members(s, id);
    if (!ids.length) continue;
    const total = (qs) =>
      Math.round(
        qs.reduce((n, v) => n + 10 * (v.byTeam[id] || 0) + (v.bonusByTeam?.[id] || 0), 0) /
          ids.length,
      );
    book(s, 'q' + s.index + id, 'quiz', { [id]: total([...s.quiz, q]) - total(s.quiz) }, id, now);
  }
}
function gameCredit(s, row, now) {
  for (const { id } of s.teams) {
    const ids = members(s, id);
    if (!ids.length) continue;
    const points = Math.round(ids.reduce((n, u) => n + row.individual[u].game, 0) / ids.length);
    book(
      s,
      'g' + s.phaseId + id,
      s.stageKind === 'bonus' ? 'bonus' : 'game',
      { [id]: points },
      id,
      now,
    );
  }
}
export function teamNames(names) {
  check(Array.isArray(names) && names.length === 4, '네 팀 이름을 확인해 주세요.');
  const clean = names.map((n) =>
    typeof n === 'string' ? n.normalize('NFC').trim().replace(/\s+/gu, ' ') : '',
  );
  check(
    clean.every((n) => [...n].length >= 2 && [...n].length <= 12 && !/[\p{C}<>]/u.test(n)) &&
      new Set(clean.map((n) => n.replaceAll(' ', '').toLowerCase())).size === 4,
    '팀 이름을 서로 다르게 2~12자로 적어 주세요.',
  );
  return clean;
}
export const SUBMISSION_GRACE = 15000;
export function gameProgress(s, inputs = {}) {
  const all = Object.keys(s.roster);
  // Older active rooms may have a smaller set of issued attempts.
  const expected = all.filter((id) => s.attempts[id]);
  const received = expected.filter((id) => inputs.results?.[id]?.attemptId === s.attempts[id]);
  return {
    expected,
    received,
    missing: expected.filter((id) => !received.includes(id)),
    absent: all.filter((id) => !expected.includes(id)),
  };
}
export function beginGame(s, now) {
  change(s, 'game');
  s.startsAt = now + 4000;
  s.endsAt = s.startsAt + activeGame(s).seconds * 1000;
  const eligible = Object.keys(s.roster);
  check(eligible.length, '참가자가 필요해요.');
  s.readyIds = eligible; // Existing 404 clients read this field for reaction games.
  s.attempts = Object.fromEntries(eligible.map((u) => [u, key()]));
  s.seed = uint();
}
function scoreRound(s, inputs) {
  const rule = activeGame(s),
    individual = {};
  const { absent } = gameProgress(s, inputs);
  for (const id of Object.keys(s.roster)) {
    const quiz = s.stageKind === 'bonus' ? 0 : s.quizPoints[id] || 0;
    let v = inputs.results?.[id];
    if (v) {
      check(
        !absent.includes(id) &&
          v.attemptId === s.attempts[id] &&
          v.gameId === s.gameId &&
          v.rulesVersion === rule.version &&
          ['early', 'miss', 'ok', 'technical', 'left'].includes(v.status),
      );
    } else v = { rawScore: 0, status: absent.includes(id) ? 'absent' : 'missing' };
    individual[id] = {
      quiz,
      game: normalizeGame(rule, v.rawScore, v.status) * (s.stageKind === 'bonus' ? 0.2 : 0.4),
      result: v,
    };
  }
  return {
    kind: s.stageKind,
    round: s.round,
    roundId: s.roundId,
    gameId: s.gameId,
    rulesVersion: s.rulesVersion,
    roster: s.roster,
    quiz: s.stageKind === 'bonus' ? [] : s.quiz,
    turns: s.stageKind === 'bonus' ? [] : s.turns,
    paths:
      s.stageKind === 'bonus'
        ? {}
        : Object.fromEntries(
            Object.entries(s.paths).map(([id, p]) => [id, { ...p, reward: boardDelta(s, id) }]),
          ),
    individual,
    seed: s.seed ?? 0,
  };
}
export function advance(state, cmd, { now, bank, inputs = {}, players, hostId }) {
  check(
    state?.config?.edition === 404 && state.sceneVersion === 404,
    '이전 여정은 기존 버전에서 마치고 새 모임을 열어 주세요.',
  );
  const s = recoverScores(structuredClone(state));
  const phase = s.phase;
  const audit = (action) =>
    s.audit.push({ at: now, by: hostId, phaseId: s.phaseId, round: s.round, action });
  check(phase !== 'closed' && (!cmd.phaseId || cmd.phaseId === s.phaseId));
  if (cmd.type === 'skip') check(phase === 'board' || phase === 'quiz');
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
    if (phase === 'quiz') {
      (s.quizPauses ??= []).push([s.pausedAt, now]);
      s.endsAt += now - s.pausedAt;
    }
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
  if (phase === 'lobby' && cmd.type === 'rename') {
    const names = teamNames(cmd.names);
    s.teams.forEach((t, i) => (t.name = names[i]));
    return s;
  }
  if (phase === 'quiz' && cmd.type === 'extend') {
    check(now < s.endsAt);
    s.endsAt += 15000;
    audit('퀴즈 15초 연장');
    return s;
  }
  if (phase === 'board' && cmd.type === 'process') {
    acceptBoard(s, inputs, cmd.team, now, false, cmd.route);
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
  if (phase === 'result' && cmd.type === 'replace') {
    const { from, to } = cmd;
    const p = players.find((v) => v.id === to);
    check(
      !s.review &&
        s.stageKind !== 'bonus' &&
        typeof from === 'string' &&
        typeof to === 'string' &&
        Object.hasOwn(s.participants, from) &&
        p &&
        to !== hostId &&
        !s.spectators.includes(to) &&
        !s.participants[to] &&
        !s.retired?.[to] &&
        !s.transfers?.some((t) => t.from === from || t.to === to),
      '기기 교체 대상을 다시 확인해 주세요.',
    );
    (s.transfers ??= []).push({ from, to, name: p.name, look: normalizeLook(p) });
    audit('다음 경기부터 기기 교체 ' + from + ' → ' + to);
    return s;
  }
  if (phase === 'result' && cmd.type === 'void') {
    const row = s.ledger.at(-1);
    check(!row.void);
    row.void = true;
    s.review = false;
    for (const e of s.scoreEvents) if (e.roundId === s.roundId) e.void = true;
    if (s.stageKind !== 'bonus')
      s.teams.forEach((t, i) =>
        Object.assign(t, s.departure[i], {
          rollCount: 0,
          shortcutReady: s.round < 5 && s.departure[i].shortcutReady,
        }),
      );
    recoverScores(s);
    audit(s.stageKind === 'bonus' ? '보너스 무효' : '이번 장 전체 무효');
    return s;
  }
  if (phase === 'result' && cmd.type === 'rematch') {
    check(!s.ledger.at(-1).void);
    const old = s.ledger.pop();
    s.review = false;
    for (const e of s.scoreEvents)
      if (e.roundId === s.roundId && ['game', 'bonus'].includes(e.kind)) e.void = true;
    recoverScores(s);
    audit('기술 장애로 전원 재경기');
    s.audit.at(-1).invalidated = old.individual;
    change(s, 'ready');
    s.attempts = {};
    s.readyIds = [];
    delete s.seed;
    return s;
  }
  if (phase === 'result' && s.review && cmd.type === 'approve') {
    audit('기술 장애 확인 · 미측정 기록 0점 승인');
    s.review = false;
    gameCredit(s, s.ledger.at(-1), now);
    return s;
  }
  check(!s.review, '측정이 중단된 기록을 먼저 확인해 주세요.');
  if (cmd.type === 'back') {
    if (phase === 'epilogue') {
      const i = closingSteps.indexOf(s.closingStep);
      check(i > 0);
      s.closingStep = closingSteps[i - 1];
      change(s, phase);
    } else {
      check(phase === 'verse' && s.sceneIndex > 0 && !isFollowUp(s));
      s.sceneIndex--;
      change(s, s.chapter === 1 && !s.sceneIndex ? 'prologue' : 'verse');
    }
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
      // Offline seats do not enter a scoring denominator until a later chapter.
      const reserved = Object.entries(cmd.teams).filter(
        ([uid, team]) => uid !== hostId && !s.participants[uid] && /^t[0-3]$/.test(team),
      );
      if (reserved.length) s.reserved = Object.fromEntries(reserved);
      s.spectators = [hostId];
      era(s, players, hostId);
      break;
    }
    case 'prologue':
    case 'verse':
      if (isFollowUp(s)) {
        check(currentScene(s));
        s.sceneIndex = 0;
        if (++s.index < s.config.per) ask(s, bank, now);
        else board(s, players, now);
      } else if (s.sceneIndex + 1 < CHAPTERS[s.chapter - 1].scenes.length) {
        s.sceneIndex++;
        change(s, 'verse');
      } else {
        s.sceneIndex = 0;
        ask(s, bank, now);
      }
      break;
    case 'quiz': {
      const q = bank[(s.round - 1) * s.config.per + s.index];
      // Never place the participants' choice numbers into a public or archived snapshot.
      const byTeam = {},
        bonusByTeam = {},
        speed = {};
      let submitted = 0;
      for (const [uid, team] of Object.entries(s.roster)) {
        const v = inputs.answers?.[uid]?.answer;
        if (!Number.isInteger(v) || v < 0 || v >= q.choices.length) continue;
        submitted++;
        if (v === q.answer) {
          byTeam[team] = (byTeam[team] || 0) + 1;
          const extra = speedBonus(s, inputs.answers[uid].receivedAt);
          if (extra) {
            speed[uid] = extra;
            bonusByTeam[team] = (bonusByTeam[team] || 0) + extra;
          }
          s.quizPoints[uid] = (s.quizPoints[uid] || 0) + 10 + extra;
        }
      }
      const revealed = {
        correct: q.answer,
        byTeam,
        bonusByTeam,
        speed,
        submitted,
        ...(q.explanation ? { explanation: q.explanation } : {}),
      };
      quizCredit(s, revealed, now);
      s.quiz.push(revealed);
      change(s, 'reveal');
      break;
    }
    case 'reveal':
      check(s.quiz.length === s.index + 1);
      delete s.question;
      if (afterAnswer(s)) {
        s.sceneIndex = s.index + 1;
        change(s, 'verse');
      } else if (++s.index < s.config.per) ask(s, bank, now);
      else board(s, players, now);
      break;
    case 'board':
      if (cmd.type === 'skip') {
        for (let i = 0; i < 2 && Object.values(s.paths).some(pendingAction); i++)
          acceptBoard(s, inputs, '', now, true);
        audit('미응답 팀 대리 굴림');
      }
      check(!Object.values(s.paths).some(pendingAction), '대표의 선택을 기다려 주세요.');
      check(s.boardTurnIndex === 1 && s.turns.length === 0);
      s.turns.push(s.paths);
      change(s, 'ready');
      break;
    case 'ready':
      beginGame(s, now);
      break;
    case 'game':
      check(
        now > s.endsAt + SUBMISSION_GRACE || !gameProgress(s, inputs).missing.length,
        '아직 들어오지 않은 기록이 있어요.',
      );
      s.ledger.push(scoreRound(s, inputs));
      s.review = Object.values(s.ledger.at(-1).individual).some((i) =>
        ['technical', 'missing'].includes(i.result.status),
      );
      if (!s.review) gameCredit(s, s.ledger.at(-1), now);
      else audit('미제출 또는 측정 중단 · 진행자 확인 대기');
      change(s, 'result');
      break;
    case 'result':
      if (s.stageKind === 'bonus') {
        s.finalResults = standings4(s);
        change(s, 'awards');
      } else if (s.chapter === 5) bonus(s, players, hostId);
      else era(s, players, hostId);
      break;
    case 'awards':
      s.closingStep = 'verse';
      change(s, 'epilogue');
      break;
    case 'epilogue': {
      check(closingSteps.includes(s.closingStep));
      const next = closingSteps[closingSteps.indexOf(s.closingStep) + 1];
      if (next) {
        s.closingStep = next;
        change(s, 'epilogue');
      } else change(s, 'closed');
      break;
    }
    default:
      throw Error('진행 상태를 다시 확인해 주세요.');
  }
  return s;
}
