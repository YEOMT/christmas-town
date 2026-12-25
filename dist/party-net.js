import { recoverScores } from './journey-tiles.js';
// This gateway shares the town's authenticated RTDB connection and presence.
// A host transaction on live sees exactly one public phase plus the inputs
// being scored. A guest can read only state and its own per-action receipts.
const phases = {
  quiz: ['answers'],
  ready: ['ready'],
  board: ['rolls', 'boxes'],
  game: ['starts', 'results'],
};
const stale = () => Error('진행 상황이 갱신됐습니다. 현재 화면을 확인하고 다시 눌러 주세요.');
const notHost = () => Error('진행 권한을 가진 창에서 조작해 주세요.');
const key = /^[a-zA-Z0-9_-]{1,96}$/;
const same = (a, b) => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const names = Object.keys(a);
  return (
    names.length === Object.keys(b).length &&
    names.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]))
  );
};
function wireState(s) {
  if (!key.test(s.sessionId || '') || !key.test(s.phaseId || '')) throw stale();
  // RTDB drops null, [] and {}. Keep an exact JSON snapshot for recovery,
  // and separately index just the fields the server checks on submission.
  const state = {
    edition: s.config.edition,
    json: JSON.stringify(s),
    choices: s.question?.choices?.length || 0,
  };
  state.scores = Object.fromEntries(
    s.teams.map(
      ({ id, score, distance, position, laps, shieldCharges, rollCount, shortcutReady }) => [
        id,
        { score, distance, position, laps, shieldCharges, rollCount, shortcutReady },
      ],
    ),
  );
  for (const k of [
    'sessionId',
    'phaseId',
    'phase',
    'revision',
    'round',
    'chapter',
    'sceneVersion',
    'sceneIndex',
    'stageKind',
    'closingStep',
    'roundId',
    'boardTurnId',
    'boardTurnIndex',
    'roster',
    'paths',
    'attempts',
    'startsAt',
    'endsAt',
    'gameId',
    'rulesVersion',
    'paused',
  ])
    if (s[k] != null) state[k] = s[k];
  if (s.config.edition === 404) state.revealed = s.quiz?.length ?? 0;
  if (s.stageKind === 'bonus') delete state.paths;
  return JSON.parse(JSON.stringify(state));
}
function unpack(state, inputs) {
  const out = {};
  for (const type of phases[state?.phase] || []) {
    for (const [uid, entry] of Object.entries(inputs?.[type] || {})) {
      if (entry.sessionId === state.sessionId && entry.phaseId === state.phaseId)
        (out[type] ||= {})[uid] =
          type === 'answers' && Number.isFinite(entry.receivedAt)
            ? { ...entry.value, receivedAt: entry.receivedAt }
            : entry.value;
    }
  }
  return out;
}
export function firebaseParty({ sdk, at, id, connectionId, host, now }) {
  const tab = at('party/control'),
    live = at('party/live');
  let visits = {};
  const users = new Set(),
    stops = [];
  let stopped = false,
    active = false,
    current = null,
    controller,
    presence,
    claiming = false;
  let stageStops = [],
    generation = 0,
    phaseKey = '',
    state = null,
    bank = null,
    inputs = {},
    loaded = false;
  function publish(error) {
    if (stopped || (!error && (!loaded || (host && controller === undefined)))) return;
    current = {
      state,
      bank,
      inputs,
      visits,
      control: host && controller === connectionId,
      ...(error ? { error } : {}),
    };
    for (const fn of users) fn(current);
  }
  const failed = () => publish('파티에 연결하지 못했어요. 방 상태와 연결을 확인해 주세요.');
  function accept(raw, records) {
    const next = raw ? recoverScores(JSON.parse(raw.json)) : null;
    if ([403, 404].includes(next?.config?.edition)) {
      const indexed = wireState(next);
      if (
        [
          'edition',
          'chapter',
          'stageKind',
          'sceneIndex',
          'sceneVersion',
          'boardTurnIndex',
          'boardTurnId',
          'revealed',
          'closingStep',
          'roundId',
          'phaseId',
          'phase',
          'revision',
          'gameId',
          'rulesVersion',
        ].some((k) => indexed[k] !== raw[k]) ||
        !same(indexed.scores, raw.scores)
      )
        return failed();
    }
    const tag = next ? next.sessionId + ':' + next.phaseId : 'empty';
    if (host) inputs = unpack(next, records);
    if (phaseKey === tag) {
      state = next;
      publish();
      return;
    }
    const previous = state;
    state = next;
    phaseKey = tag;
    const epoch = ++generation;
    for (const stop of stageStops) stop();
    stageStops = [];
    loaded = false;
    current = null;
    if (!host) inputs = {};
    const finish = () => {
      if (epoch !== generation || stopped) return;
      loaded = true;
      publish();
    };
    if (!state) {
      bank = null;
      finish();
      return;
    }
    if (host) {
      if (bank && previous?.sessionId === next.sessionId) {
        finish();
        return;
      }
      bank = null;
      sdk
        .get(at('partyPrivate/' + state.sessionId))
        .then((snapshot) => {
          if (epoch !== generation || stopped) return;
          bank = JSON.parse(snapshot.val().json);
          finish();
        })
        .catch(failed);
      return;
    }
    const pending = new Set(phases[state.phase] || []);
    if (!pending.size) {
      finish();
      return;
    }
    // Own receipts must be loaded before the UI can decide to launch a game.
    for (const type of [...pending]) {
      stageStops.push(
        sdk.onValue(
          at('party/live/inputs/' + type + '/' + id),
          (snap) => {
            if (epoch !== generation || stopped) return;
            const record = snap.val();
            // Immutable receipts disappear before the new phase reaches this separate listener.
            // Keep the last confirmed value until accept() changes generation.
            if (!record && inputs[type]?.[id]) return;
            inputs = { ...inputs };
            delete inputs[type];
            if (record && record.sessionId === state.sessionId && record.phaseId === state.phaseId)
              inputs[type] = { [id]: record.value };
            pending.delete(type);
            if (!pending.size) finish();
          },
          failed,
        ),
      );
    }
  }
  function check() {
    if (stopped || !host || controller !== connectionId) throw notHost();
  }
  async function acquire(force) {
    if (!host || stopped) throw notHost();
    const answer = await sdk.runTransaction(
      tab,
      (old) => {
        if (stopped || (!force && old && old !== connectionId && presence?.[old])) return;
        return connectionId;
      },
      { applyLocally: false },
    );
    if (!answer.committed && force) throw notHost();
  }
  function autoClaim() {
    if (
      stopped ||
      claiming ||
      controller === undefined ||
      !presence?.[connectionId] ||
      presence[controller]
    )
      return;
    claiming = true;
    acquire(false)
      .catch(failed)
      .finally(() => {
        claiming = false;
      });
  }
  function watch() {
    if (active || stopped) return;
    active = true;
    stops.push(
      sdk.onValue(
        at(host ? 'party/visits' : 'party/visits/' + id),
        (snap) => {
          visits = host ? snap.val() || {} : { [id]: snap.val() };
          publish();
        },
        failed,
      ),
    );
    if (host) {
      stops.push(
        sdk.onValue(
          tab,
          (snap) => {
            controller = snap.val();
            autoClaim();
            publish();
          },
          failed,
        ),
        sdk.onValue(
          at('presence/' + id),
          (snap) => {
            presence = snap.val();
            autoClaim();
          },
          failed,
        ),
        sdk.onValue(
          live,
          (snap) => {
            const val = snap.val();
            accept(val?.state, val?.inputs);
          },
          failed,
        ),
      );
    } else stops.push(sdk.onValue(at('party/live/state'), (snap) => accept(snap.val()), failed));
  }
  async function create(next, questions) {
    check();
    const first = wireState(next);
    if (state && state.phase !== 'closed') throw stale();
    const parent = state?.sessionId || '-';
    if (parent === next.sessionId) throw stale();
    // Bind each private bank to a single predecessor. It can never be
    // replayed after a later session has replaced its public snapshot.
    const value = { json: JSON.stringify(questions), parent, tab: connectionId };
    const stored = await sdk.runTransaction(
      at('partyPrivate/' + next.sessionId),
      (old) => (old ? undefined : value),
      { applyLocally: false },
    );
    if (!same(stored.snapshot.val(), value)) throw stale();
    check();
    const tx = await sdk.runTransaction(
      live,
      (old) => {
        if (
          stopped ||
          controller !== connectionId ||
          (old?.state?.sessionId || '-') !== parent ||
          (old && old.state.phase !== 'closed')
        )
          return;
        return { tab: connectionId, state: first };
      },
      { applyLocally: false },
    );
    if (!tx.committed) throw stale();
  }
  async function commit(expected, next, expectedInputs = inputs) {
    check();
    if (
      !expected ||
      expected.sessionId !== next.sessionId ||
      next.revision !== expected.revision + 1
    )
      throw stale();
    const saved = wireState(next);
    const tx = await sdk.runTransaction(
      live,
      (old) => {
        const prev = old?.state;
        if (
          !prev ||
          stopped ||
          controller !== connectionId ||
          prev.sessionId !== expected.sessionId ||
          prev.revision !== expected.revision ||
          prev.phaseId !== expected.phaseId ||
          !same(expectedInputs, unpack(prev, old.inputs))
        )
          return;
        const draft = { tab: connectionId, previous: prev.phaseId, state: saved };
        if (saved.phaseId === prev.phaseId && old.inputs) draft.inputs = old.inputs;
        return draft;
      },
      { applyLocally: false },
    );
    if (!tx.committed) throw stale();
  }
  async function submit(expected, type, value) {
    if (
      stopped ||
      !loaded ||
      !state ||
      state.phaseId !== expected?.phaseId ||
      state.sessionId !== expected.sessionId ||
      !phases[state.phase]?.includes(type)
    )
      throw stale();
    if (
      state.roundId !== expected.roundId ||
      (state.phase === 'board' && expected.boardTurnId !== state.boardTurnId)
    )
      throw stale();
    if (
      ['starts', 'results'].includes(type) &&
      (!state.attempts[id] || state.attempts[id] !== value.attemptId)
    )
      throw stale();
    const entry = {
      sessionId: state.sessionId,
      phaseId: state.phaseId,
      roundId: state.roundId,
      ...(state.phase === 'board' ? { boardTurnId: state.boardTurnId } : {}),
      value,
      ...(type === 'answers' && state.config.edition === 404
        ? { receivedAt: sdk.serverTimestamp() }
        : {}),
    };
    const receipt = await sdk.runTransaction(
      at('party/live/inputs/' + type + '/' + id),
      (old) => (old || stopped ? undefined : entry),
      { applyLocally: false },
    );
    // Two tabs cannot both acquire a single play attempt. Other acknowledgments
    // may be retried, but cannot replace what was actually received.
    const saved = receipt.snapshot.val();
    if (
      !receipt.committed &&
      (type === 'starts' ||
        !same(saved, { ...entry, ...(entry.receivedAt ? { receivedAt: saved?.receivedAt } : {}) }))
    )
      throw stale();
    return receipt.snapshot.val().value;
  }
  return {
    now,
    subscribe(fn) {
      if (stopped) throw stale();
      users.add(fn);
      watch();
      if (current) fn(current);
      return () => users.delete(fn);
    },
    async enter(expected) {
      if (stopped || !state || state.sessionId !== expected.sessionId) throw stale();
      await sdk.set(at('party/visits/' + id), state.sessionId);
    },
    create,
    commit,
    submit,
    claim: () => acquire(true),
    close() {
      stopped = true;
      for (const stop of [...stops, ...stageStops]) stop();
      users.clear();
    },
  };
}
