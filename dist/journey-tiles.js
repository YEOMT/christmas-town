// Shared clockwise circuit. Positions are always zero-based offsets from START.
export const TILES = Object.freeze([
  'start',
  'star',
  'gift',
  'minus5',
  'shield',
  'star',
  'steal',
  'gold',
  'shortcut',
  'gamble',
  'star',
  'share',
  'minus10',
  'star',
  'gift',
  'gold',
  'minus5',
  'steal',
  'express',
  'star',
]);
export const SIZE = TILES.length;
export const tileName = {
  shortcut: '별빛 다리',
  bonus: '보너스',
  start: '출발',
  star: '별빛',
  gift: '선물',
  gold: '황금별',
  steal: '가져오기',
  minus5: '눈보라',
  minus10: '폭설',
  shield: '보호막',
  share: '나눔',
  gamble: '복불복',
  express: '급행',
  lap: '완주',
  guard: '방어',
  quiz: '퀴즈',
  game: '경기',
};
export function rewardKind(round, node) {
  return TILES[node];
}
export function balances(s) {
  const totals = Object.fromEntries(s.teams.map((t) => [t.id, 0]));
  const ids = new Set();
  for (const e of s.scoreEvents) {
    if (ids.has(e.eventId) || e.sessionId !== s.sessionId)
      throw Error('점수 내역을 확인해 주세요.');
    ids.add(e.eventId);
    if (e.void) continue;
    for (const [id, delta] of Object.entries(e.deltaByTeam)) {
      totals[id] += delta;
      if (!Number.isSafeInteger(totals[id]) || totals[id] < 0)
        throw Error('점수 범위를 확인해 주세요.');
    }
  }
  return totals;
}
export function recoverScores(s) {
  if (![402, 403].includes(s?.config?.edition)) return s;
  const totals = balances(s);
  for (const t of s.teams) t.score = totals[t.id];
  return s;
}
// A transfer is one event. The host commits all affected balances in the same live transaction.
export function book(s, id, kind, deltaByTeam, actorTeam, now, targetTeam = null) {
  const eventId = s.roundId + '-' + id;
  if (s.scoreEvents.some((e) => e.eventId === eventId)) throw Error('이미 반영한 점수예요.');
  for (const [team, d] of Object.entries(deltaByTeam)) {
    const t = s.teams.find((v) => v.id === team);
    if (!Number.isSafeInteger(d) || !t || t.score + d < 0)
      throw Error('점수 범위를 확인해 주세요.');
    t.score += d;
  }
  s.scoreEvents.push({
    eventId,
    roundId: s.roundId,
    sessionId: s.sessionId,
    round: s.round,
    boardTurnId: s.phase === 'board' ? s.boardTurnId : null,
    actorTeam,
    targetTeam,
    kind,
    deltaByTeam,
    createdAt: now,
  });
}
export function boardDelta(s, id, round = s.round) {
  return s.scoreEvents
    .filter((e) => !e.void && e.round === round && e.boardTurnId)
    .reduce((n, e) => n + (e.deltaByTeam[id] || 0), 0);
}
export const canChoose = (t) => t?.position === 8 && t.shortcutReady === true;
export function validRoll(t, v) {
  if (!v || v.ok !== true) return false;
  return canChoose(t)
    ? Object.keys(v).length === 2 && ['normal', 'shortcut'].includes(v.route)
    : Object.keys(v).length === 1;
}
export function resolveBoard(s, id, request, now, draw) {
  const p = s.paths[id],
    t = s.teams.find((v) => v.id === id),
    prefix = s.boardTurnId + '-' + id;
  if (!t || !p || p.turnId !== s.boardTurnId || p.reward != null) throw Error('지난 차례예요.');
  const active = s.teams.filter((v) => v !== t && Object.values(s.roster).includes(v.id));
  const credit = (kind, amount, other = {}, target = null) => {
    const delta = Math.max(-t.score, amount);
    book(s, prefix + '-' + kind, kind, { [id]: delta, ...other }, id, now, target);
    p.net += delta;
    p.effects.push({ kind, delta, target });
  };
  function travel(n) {
    const old = t.laps;
    for (let i = 0; i < n; i++) {
      t.distance += p.shortcutUsed && p.steps === 0 ? 6 : 1;
      t.position = t.distance % SIZE;
      p.travelTrace.push(t.position);
      p.steps++;
    }
    t.laps = Math.floor(t.distance / SIZE);
    p.node = t.position;
    if (t.laps > old) credit('lap', 20 * (t.laps - old));
  }
  if (!p.die) {
    if (!validRoll(t, request) || t.rollCount !== s.boardTurnIndex - 1)
      throw Error('다시 굴릴 수 없어요.');
    p.die = draw(6) + 1;
    p.rollId = prefix;
    t.rollCount++;
    p.effects = [];
    p.net = 0;
    p.steps = 0;
    p.route = request.route ?? 'normal';
    p.shortcutUsed = p.route === 'shortcut';
    p.travelTrace = [t.position];
    p.diceSteps = p.die;
    t.shortcutReady = false;
    travel(p.die);
    if (TILES[p.node] === 'express') {
      credit('express', 0);
      travel(2);
    }
    p.kind = TILES[p.node];
    if (p.kind === 'gift') {
      p.awaitBox = true;
      return;
    }
  } else {
    if (!p.awaitBox || ![0, 1, 2].includes(request.box)) throw Error('선물을 확인해 주세요.');
    p.box = request.box;
    p.awaitBox = false;
  }
  const kind = p.kind;
  const guard = (v) => {
    if (!v.shieldCharges) return false;
    v.shieldCharges = 0;
    credit('guard', 0, {}, v.id);
    return true;
  };
  if (kind === 'shortcut') {
    p.granted = t.shortcutReady = !(s.round === 5 && s.boardTurnIndex === 2);
  } else if (kind === 'steal') {
    const v = active.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))[0];
    if (!v) credit(kind, 0);
    else if (!guard(v)) {
      const n = Math.min(5, v.score);
      credit(kind, n, { [v.id]: -n }, v.id);
    }
  } else if (kind === 'share') credit(kind, 5, Object.fromEntries(active.map((v) => [v.id, 2])));
  else if (kind === 'shield') {
    t.shieldCharges = 1;
    credit(kind, 0);
  } else if (kind !== 'start' && kind !== 'express') {
    const d =
      kind === 'gift'
        ? 5 * ((draw(4) + p.box) % 4)
        : kind === 'gamble'
          ? draw(2)
            ? 15
            : -10
          : { star: 5, gold: 10, minus5: -5, minus10: -10 }[kind];
    if (d >= 0 || !guard(t)) credit(kind, d);
  }
  p.reward = p.net;
}
