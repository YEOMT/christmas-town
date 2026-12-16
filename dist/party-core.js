import { resolveBoard, book, boardDelta, recoverScores, balances } from './journey-tiles.js';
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
  ['starlight', '별빛 날리기', 55, '각도를 고르고, 힘이 찰 때 한 번 더 눌러요.', 'star'],
  ['tower', '선물탑 쌓기', 85, '상자가 포개질 때 눌러요.', 'gift'],
  ['ski', '눈길 스키', 40, '누르면 방향이 바뀌어요.', 'mountain-snow'],
  ['reaction', '번개 두더지', 9, '나타나면 한 번!', 'zap'],
  ['gifts', '예물 뽑기', 75, '방향키로 조준하고 집게를 내려요.', 'gem'],
  ['bowling', '펭귄 볼링', 75, '회전, 방향, 힘을 차례로 눌러요.', 'circle-dot'],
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
        people[id].points += score;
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
  check([12, 18].includes(bank.length));
  check([15, 25, 40].includes(quizSeconds));
  const teams = TEAM_NAMES.map((name, i) => ({
    id: 't' + i,
    name,
    score: 0,
    position: 0,
    distance: 0,
    laps: 0,
    shieldCharges: 0,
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
    scoreEvents: [],
    boardTurnIndex: 0,
    boardTurnId: null,
    audit: [],
    config: { per: bank.length / 6, sample, quizSeconds, solo, gated, games: GAMES4, edition: 402 },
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
  s.boardTurnIndex = 0;
  s.boardTurnId = null;
  s.turns = [];
  s.review = false;
  for (const t of s.teams) t.rollCount = 0;
  s.departure = s.teams.map(({ distance, position, laps, shieldCharges }) => ({
    distance,
    position,
    laps,
    shieldCharges,
  }));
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
  s.boardTurnIndex++;
  s.boardTurnId = s.phaseId;
  s.paths = {};
  for (const { id, position } of s.teams) {
    const ids = members(s, id);
    if (!ids.length) continue;
    const online = ids.filter((u) => players.some((p) => p.id === u));
    const pool = online.length ? online : ids;
    const last = (s.turns.at(-1) || s.ledger.at(-1)?.paths)?.[id]?.rep;
    s.paths[id] = {
      turnId: s.boardTurnId,
      from: position,
      rep: pool[(pool.indexOf(last) + 1) % pool.length],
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
function acceptBoard(s, inputs, proxy, now, force = false) {
  let changed = false;
  for (const [id, p] of Object.entries(s.paths)) {
    const type = pendingAction(p);
    if (!type) continue;
    const request = inputs[type]?.[p.rep];
    if (!request && !force && !(proxy === id && now >= p.since + 10000)) continue;
    if (!request) (p.proxy ??= []).push(type);
    resolveBoard(s, id, request ?? (type === 'rolls' ? { ok: true } : { box: 0 }), now, pick);
    p.since = now;
    changed = true;
  }
  check(changed, '아직 대표가 선택할 시간이에요.');
}
function quizCredit(s, q, now) {
  for (const { id } of s.teams) {
    const ids = members(s, id);
    if (!ids.length) continue;
    const correct = (qs) =>
      qs.reduce((n, v) => n + ids.filter((u) => v.answers[u] === v.correct).length, 0);
    const total = (qs) => Math.round((40 * correct(qs)) / (s.config.per * ids.length));
    book(s, 'q' + s.index + id, 'quiz', { [id]: total([...s.quiz, q]) - total(s.quiz) }, id, now);
  }
}
function gameCredit(s, row, now) {
  for (const { id } of s.teams) {
    const ids = members(s, id);
    if (!ids.length) continue;
    const points = Math.round(ids.reduce((n, u) => n + row.individual[u].game, 0) / ids.length);
    book(s, 'g' + s.phaseId + id, 'game', { [id]: points }, id, now);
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
          ['early', 'miss', 'ok', 'technical', 'left'].includes(v.status),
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
    turns: s.turns,
    paths: Object.fromEntries(
      Object.entries(s.paths).map(([id, p]) => [id, { ...p, reward: boardDelta(s, id) }]),
    ),
    individual,
    seed: s.seed ?? 0,
  };
}
export function advance(state, cmd, { now, bank, inputs = {}, players, hostId }) {
  check(state?.config?.edition === 402, '이전 여정은 기존 버전에서 마치고 새 모임을 열어 주세요.');
  const s = recoverScores(structuredClone(state));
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
    s.review = false;
    for (const e of s.scoreEvents) if (e.round === s.round) e.void = true;
    s.teams.forEach((t, i) => Object.assign(t, s.departure[i], { rollCount: 0 }));
    recoverScores(s);
    audit('기술 장애로 이번 라운드 전체 무효');
    return s;
  }
  if (phase === 'result' && cmd.type === 'rematch') {
    check(!s.ledger.at(-1).void);
    const old = s.ledger.pop();
    s.review = false;
    for (const e of s.scoreEvents) if (e.round === s.round && e.kind === 'game') e.void = true;
    recoverScores(s);
    audit('기술 장애로 전원 재경기');
    s.audit.at(-1).invalidated = old.individual;
    change(s, 'ready');
    s.attempts = {};
    return s;
  }
  if (phase === 'result' && s.review && cmd.type === 'approve') {
    audit('기술 장애 확인 · 미측정 기록 0점 승인');
    s.review = false;
    gameCredit(s, s.ledger.at(-1), now);
    return s;
  }
  check(!s.review, '측정이 중단된 기록을 먼저 확인해 주세요.');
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
      const revealed = { correct: q.answer, answers };
      quizCredit(s, revealed, now);
      s.quiz.push(revealed);
      change(s, 'reveal');
      break;
    }
    case 'reveal':
      delete s.question;
      if (++s.index < s.config.per) ask(s, bank, now);
      else board(s, players, now);
      break;
    case 'board':
      if (cmd.type === 'skip') {
        for (let i = 0; i < 2 && Object.values(s.paths).some(pendingAction); i++)
          acceptBoard(s, inputs, '', now, true);
        audit('미응답 팀 대리 굴림');
      }
      check(!Object.values(s.paths).some(pendingAction), '대표의 선택을 기다려 주세요.');
      s.turns.push(s.paths);
      if (s.boardTurnIndex === 1) board(s, players, now);
      else {
        check(s.boardTurnIndex === 2);
        change(s, 'ready');
      }
      break;
    case 'ready':
      if (cmd.type !== 'skip') {
        s.readyIds = Object.keys(inputs.ready || {});
        beginGame(s, now);
        break;
      }
      s.ledger.push(scoreRound(s, {}));
      gameCredit(s, s.ledger.at(-1), now);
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
      s.review = Object.values(s.ledger.at(-1).individual).some(
        (i) => i.result.status === 'technical',
      );
      if (!s.review) gameCredit(s, s.ledger.at(-1), now);
      else audit('측정 중단 · 진행자 확인 대기');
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
