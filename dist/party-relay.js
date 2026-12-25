// A single in-memory rehearsal authority for the existing LAN and browser
// transports. No Firebase reads, secondary rooms or shared quiz answer keys.
import { validRoll } from './journey-tiles.js';
import { activeGame, advance, createParty, pendingAction } from './party-core.js';
import { parseBank } from './party-content.js';
const check = (ok, msg = '진행 상황이 바뀌었어요. 다시 확인해 주세요.') => {
  if (!ok) throw Error(msg);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function validate(s, inputs, uid, type, v, now) {
  check(s.roster[uid] && v && typeof v === 'object' && (!s.paused || type === 'results'));
  const path = s.paths[s.roster[uid]];
  switch (type) {
    case 'answers':
      return (
        s.phase === 'quiz' &&
        now <= s.endsAt &&
        Number.isInteger(v.answer) &&
        v.answer >= 0 &&
        v.answer < s.question.choices.length &&
        same(v, { answer: v.answer })
      );
    case 'ready':
      return s.phase === 'ready' && same(v, { ok: true });
    case 'rolls':
    case 'boxes':
      if (s.phase !== 'board' || path?.rep !== uid || pendingAction(path) !== type) return false;
      return type === 'boxes'
        ? [0, 1, 2].includes(v.box) && same(v, { box: v.box })
        : validRoll(
            s.teams.find((t) => t.id === s.roster[uid]),
            v,
          );
    case 'starts':
    case 'results': {
      if (s.phase !== 'game' || !s.attempts[uid] || s.attempts[uid] !== v.attemptId) return false;
      if (type === 'starts') return now <= s.endsAt && same(v, { attemptId: v.attemptId });
      const g = activeGame(s);
      return (
        !!inputs.starts?.[uid] &&
        now >= s.startsAt &&
        now <= s.endsAt + 15000 &&
        g.id === v.gameId &&
        g.version === v.rulesVersion &&
        ['ok', 'early', 'miss', 'technical', 'left'].includes(v.status) &&
        Number.isInteger(v.rawScore) &&
        v.rawScore >= 0 &&
        v.rawScore <= g.max &&
        (v.status === 'ok' || v.rawScore === 0) &&
        Number.isFinite(v.seconds) &&
        v.seconds >= 0 &&
        v.seconds <= g.seconds &&
        typeof v.detail === 'string' &&
        v.detail.length <= 80 &&
        Object.keys(v).length === 7
      );
    }
    default:
      return false;
  }
}
export function hallAuthority(town, notify) {
  let state = null,
    bank = null,
    visits = {},
    inputs = {},
    serial = 0;
  const hostId = town.event?.creatorId;
  const snapshot = (uid) => {
    const control = uid === hostId;
    const own = Object.fromEntries(
      Object.entries(inputs)
        .filter(([, rows]) => rows[uid])
        .map(([type, rows]) => [
          type,
          { [uid]: type === 'answers' ? { answer: rows[uid].answer } : rows[uid] },
        ]),
    );
    return {
      serial,
      state,
      control,
      bank: control ? bank : null,
      visits: control ? visits : { [uid]: visits[uid] || null },
      inputs: control ? inputs : own,
      serverTime: Date.now(),
    };
  };
  function act(uid, req) {
    try {
      check(hostId && !town.closed && town.players.some((p) => p.id === uid));
      const { op, sessionId, phaseId, revision, value, type } = req;
      const now = Date.now();
      let everyone = false;
      if (op === 'create') {
        check(
          uid === hostId &&
            !town.round &&
            (!state || state.phase === 'closed') &&
            (state?.sessionId || null) === sessionId,
        );
        const questions = parseBank(JSON.stringify(req.bank));
        state = createParty([], {}, questions, {
          quizSeconds: req.quizSeconds,
          sample: !!req.sample,
          gated: true,
        });
        visits = {};
        inputs = {};
        bank = questions;
        everyone = true;
      } else {
        check(state && state.phase !== 'closed' && state.sessionId === sessionId);
        if (op === 'enter') {
          check(uid !== hostId && !['epilogue', 'awards'].includes(state.phase));
          visits = { ...visits, [uid]: sessionId };
        } else if (op === 'commit') {
          check(
            uid === hostId &&
              state.revision === revision &&
              state.phaseId === phaseId &&
              req.serial === serial,
          );
          const players = town.players.filter((p) => visits[p.id] === sessionId);
          const next = advance(state, req.cmd, { bank, players, now, inputs, hostId });
          if (next.phaseId !== phaseId) inputs = {};
          state = next;
          everyone = true;
        } else {
          check(
            op === 'submit' &&
              state.phaseId === phaseId &&
              typeof type === 'string' &&
              req.roundId === state.roundId &&
              (state.phase !== 'board' || req.boardTurnId === state.boardTurnId),
          );
          const old = Object.hasOwn(inputs, type) && inputs[type][uid];
          if (old) {
            check(
              type !== 'starts' && same(type === 'answers' ? { answer: old.answer } : old, value),
            );
            return { ok: true };
          }
          check(validate(state, inputs, uid, type, value, now), '지금은 이 동작을 할 수 없어요.');
          const accepted = type === 'answers' ? { answer: value.answer, receivedAt: now } : value;
          inputs = { ...inputs, [type]: { ...inputs[type], [uid]: accepted } };
        }
      }
      serial++;
      notify(everyone ? null : uid);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }
  return { act, snapshot };
}
export function hallClient(send) {
  let current,
    offset = 0;
  const listeners = new Set();
  const receive = (packet) => {
    if (!packet || (current && current.serial > packet.serial)) return;
    const first = !current;
    current = packet;
    const delta = packet.serverTime - Date.now();
    if (first || Math.abs(delta - offset) > 3000) offset = delta;
    for (const fn of listeners) fn(packet);
  };
  async function request(op, expected, data) {
    const res = await send({
      op,
      sessionId: expected?.sessionId || null,
      phaseId: expected?.phaseId,
      revision: expected?.revision,
      roundId: expected?.roundId,
      boardTurnId: expected?.boardTurnId,
      serial: current?.serial,
      ...data,
    });
    if (!res?.ok) throw Error(res?.error || '연결을 확인해 주세요.');
  }
  return {
    receive,
    now: () => Date.now() + offset,
    subscribe(fn) {
      listeners.add(fn);
      if (current) fn(current);
      return () => listeners.delete(fn);
    },
    enter: (s) => request('enter', s),
    create: (next, bank) =>
      request('create', current?.state, {
        bank,
        quizSeconds: next.config.quizSeconds,
        sample: next.config.sample,
      }),
    commit: (s, next, inputs, cmd) => request('commit', s, { cmd }),
    submit: (s, type, value) => request('submit', s, { type, value }),
    close() {
      listeners.clear();
    },
  };
}
