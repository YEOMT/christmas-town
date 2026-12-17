import { normalizeLook } from './character-styles.js';
import { firebaseParty } from './party-net.js';
import {
  firebaseConfig,
  firebaseConfigured,
  PROTOCOL_VERSION,
  FIREBASE_JOIN_TIMEOUT_MS,
} from './firebase-config.js';
import {
  applyAction,
  freshState,
  identifyHost,
  makeKey,
  newPlayer,
  setAppearance,
  visibleState,
  PLAZA_ENTRY,
} from './room-core.js';
import { activeTotal, isArcade } from './score-rules.js';
import { updateBestRecord } from './room-core.js';
import { EVENT_ROOM, roomName } from './room-entry.js';

// Official modular CDN SDK; no Cloud Functions, Cloud Run or paid backend.
const SDK_VERSION = '13.4.0';
let sdkPromise;
function loadSDK() {
  sdkPromise ||= Promise.all(
    ['app', 'auth', 'database'].map(
      (name) => import(`https://www.gstatic.com/firebasejs/${SDK_VERSION}/firebase-${name}.js`),
    ),
  )
    .then((parts) => Object.assign({}, ...parts))
    .catch(() => {
      sdkPromise = null;
      throw Error('Firebase를 불러올 수 없어요. 인터넷 연결을 확인해 주세요.');
    });
  return sdkPromise;
}

function plain(value) {
  if (Array.isArray(value)) return value.map((v) => plain(v) ?? null);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, v]) => v !== undefined)
        .map(([key, v]) => [key, plain(v)]),
    );
  return typeof value === 'number' && !Number.isFinite(value) ? null : value;
}
function changes(before, after) {
  const patch = {};
  for (const key of new Set([...Object.keys(before || {}), ...Object.keys(after || {})])) {
    if (JSON.stringify(before?.[key]) !== JSON.stringify(after?.[key]))
      patch[key] = plain(after?.[key] ?? null);
  }
  return patch;
}
function failure(error) {
  const code = String(error?.code || '');
  let message = error?.message || '광장과 연결할 수 없어요. 잠시 뒤 다시 시도해 주세요.';
  if (/permission.denied|PERMISSION_DENIED/i.test(code + message))
    message = '이 모임에 연결할 권한을 확인하지 못했어요. 새로고침한 뒤 다시 입장해 주세요.';
  if (/auth\/operation-not-allowed/.test(code))
    message = '모임의 익명 로그인이 아직 준비되지 않았어요. 운영자에게 알려 주세요.';
  if (/quota|too-many-requests/.test(code))
    message = '지금 접속이 몰리고 있어요. 잠시 쉬었다가 다시 입장해 주세요.';
  return { ok: false, error: message };
}

async function session(room, injectedSDK) {
  if (!injectedSDK && !firebaseConfigured()) throw Error('온라인 모임 연결을 준비하고 있어요.');
  if (!EVENT_ROOM.test(room)) throw Error('초대 코드를 확인해 주세요.');
  const sdk = injectedSDK || (await loadSDK());
  const app =
    sdk.getApps().find((item) => item.name === 'christmas-town') ||
    sdk.initializeApp(firebaseConfig, 'christmas-town');
  const auth = sdk.getAuth(app);
  let persistentAuth = true;
  try {
    await sdk.setPersistence(auth, sdk.browserLocalPersistence);
  } catch {
    persistentAuth = false;
    await sdk.setPersistence(auth, sdk.inMemoryPersistence);
  }
  await auth.authStateReady();
  const user = auth.currentUser || (await sdk.signInAnonymously(auth)).user;
  const id = user.uid;
  const db = sdk.getDatabase(app);
  const path = `towns/${room}`;
  // The previous control branch is archived read-only. Old ceremony
  // snapshots had a 400-point total and must never become current again.
  const at = (key = '') => {
    const suffix = key.replace(/^control(?=\/|$)/, 'controlV4');
    return sdk.ref(db, suffix ? `${path}/${suffix}` : path);
  };
  return { sdk, db, at, id, persistentAuth };
}
async function readMeta(sdk, at) {
  const [result, ended] = await Promise.all([sdk.get(at('meta')), sdk.get(at('control/closed'))]);
  const meta = result.val();
  if (!meta?.creatorId)
    throw Error('이 초대 코드의 모임을 찾을 수 없어요. 진행자에게 코드를 확인해 주세요.');
  if (meta.protocol != null && meta.protocol !== PROTOCOL_VERSION)
    throw Error('마을 버전이 달라요. 최신 주소로 다시 열어 주세요.');
  if (ended.val() === true) throw Error('이미 마감된 모임이에요.');
  return meta;
}
async function withDeadline(signal, start, ms = FIREBASE_JOIN_TIMEOUT_MS) {
  const guard = new AbortController();
  const cancel = () => guard.abort();
  const timer = setTimeout(cancel, ms);
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    const timedOut = new Promise((_, reject) =>
      guard.signal.addEventListener(
        'abort',
        () => reject(Error('접속 시간이 길어지고 있어요. 인터넷을 확인하고 다시 시도해 주세요.')),
        { once: true },
      ),
    );
    if (signal?.aborted) cancel();
    return await Promise.race([timedOut, start(guard.signal)]);
  } catch (error) {
    cancel();
    throw Error(failure(error).error);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}
export function getFirebaseEventInfo(room, signal) {
  return withDeadline(signal, async () => {
    const { sdk, at } = await session(room);
    return { name: (await readMeta(sdk, at)).name };
  });
}
// The injectable SDK argument is only used by local adapter contract tests.
export function connectFirebaseTown(options, injectedSDK) {
  return withDeadline(options.signal, (guard) => enter(options, injectedSDK, guard));
}
async function enter(
  { room, createEvent = null, profile = {}, onState = () => {}, onStatus = () => {} },
  injectedSDK,
  guard,
) {
  const { sdk, at, db, id, persistentAuth } = await session(room, injectedSDK);
  guard.throwIfAborted();
  const playerRef = at(`players/${id}`);
  const recordRef = at(`records/${id}`);
  const connectionId = makeKey();
  const presenceRef = at(`presence/${id}/${connectionId}`);
  let clockOffset = 0,
    party;
  const now = () => Date.now() + clockOffset;
  let closed = false,
    ready = false,
    online = false,
    hasConnected = false,
    localPlayer,
    moveTimer,
    initialTimer,
    emitTimer,
    queue = Promise.resolve(),
    pendingMovement = {};
  const unsubscribers = [];
  const claims = new Map();
  let epoch = 0;
  let activeMove = Promise.resolve();
  function checkConnection(expected) {
    if (closed || expected !== epoch) throw Error('연결이 바뀌었어요. 다시 눌러 주세요.');
  }
  const cache = {
    players: {},
    presence: {},
    records: {},
    control: {},
    finished: {},
    seats: {},
    churchSlots: {},
    chat: {},
    ornaments: {},

    ribbons: {},
  };

  guard.addEventListener('abort', close, { once: true });
  unsubscribers.push(
    sdk.onValue(sdk.ref(db, '.info/serverTimeOffset'), (snapshot) => {
      clockOffset = Number(snapshot.val()) || 0;
    }),
  );
  if (createEvent) {
    const name = roomName(createEvent.name);
    if (!name) throw Error('행사 이름을 입력해 주세요.');
    const created = await sdk.runTransaction(
      at('meta'),
      (current) => {
        if (!current && !closed)
          return { creatorId: id, name, createdAt: now(), protocol: PROTOCOL_VERSION };
        return undefined;
      },
      { applyLocally: false },
    );
    // A lost create response can be retried without writing immutable metadata.
    if (!created.committed && created.snapshot.val()?.creatorId !== id)
      throw Error('이미 사용 중인 초대 코드예요. 새 모임을 만들어 주세요.');
  }
  const meta = await readMeta(sdk, at);
  guard.throwIfAborted();
  cache.meta = meta;
  await sdk.set(at(`members/${id}`), true);
  const initialKeys = [
    'players',
    'presence',
    'records',
    'control',
    'official35',
    'seats',
    'churchSlots',

    'ribbons',
  ];
  await Promise.all(
    initialKeys.map(async (key) => {
      cache[key] = (await sdk.get(at(key))).val() || {};
    }),
  );

  guard.throwIfAborted();
  if (cache.control.closed === true) throw Error('이미 마감된 모임이에요.');
  const previous = cache.players[id];
  const hasOtherTab = Object.keys(cache.presence[id] || {}).length > 0;
  localPlayer = previous ? plain(previous) : newPlayer(makeKey(), profile, now());
  localPlayer.id = id;
  if (!isArcade(localPlayer.attempt?.gameId)) delete localPlayer.attempt;
  if (!isArcade(localPlayer.game?.id)) delete localPlayer.game;
  if (
    !previous ||
    !hasOtherTab ||
    (previous.area === 'church' && cache.churchSlots[previous.churchSlot] !== id)
  ) {
    localPlayer.area = 'plaza';
    localPlayer.seat = null;
    localPlayer.churchSlot = null;
    localPlayer.x = Number.isFinite(previous?.plazaPosition?.x)
      ? previous.plazaPosition.x
      : PLAZA_ENTRY.x;
    localPlayer.y = Number.isFinite(previous?.plazaPosition?.y)
      ? previous.plazaPosition.y
      : PLAZA_ENTRY.y;
    localPlayer.direction = 'front';
    localPlayer.game = null;
  }
  localPlayer.joinedAt = previous?.joinedAt ?? now();
  localPlayer.emote = '';
  localPlayer.emoteUntil = 0;
  if (!previous) setAppearance(localPlayer, profile);
  await sdk.set(playerRef, plain(localPlayer));
  guard.throwIfAborted();
  cache.players[id] = plain(localPlayer);

  function currentState() {
    const state = freshState();
    state.event = { ...cache.meta };
    state.players = Object.values(cache.players || {})
      .filter((p) => p?.id && Object.keys(cache.presence[p.id] || {}).length)
      .map((p) => {
        const player = plain(p.id === id ? localPlayer : p);
        if (player.area === 'church' && cache.churchSlots[player.churchSlot] !== player.id) {
          player.area = 'plaza';
          player.seat = null;
          player.x = player.plazaPosition?.x ?? PLAZA_ENTRY.x;
          player.y = player.plazaPosition?.y ?? PLAZA_ENTRY.y;
        }
        if (player.seat != null && cache.seats[player.seat] !== player.id) player.seat = null;
        return player;
      });
    // Local actions are allowed while the presence listener catches up.
    if (!state.players.some((p) => p.id === id) && !closed) state.players.push(plain(localPlayer));
    state.scores = Object.values(cache.records || {})
      .filter((entry) => entry?.id)
      .map(({ completed, ...entry }) => ({
        ...entry,
        games: entry.games || {},
        total: activeTotal(entry.games),
      }));
    state.scores.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'ko'));
    state.officialResults = cache.official35 || {};
    state.round = isArcade(cache.control?.round?.gameId) ? plain(cache.control.round) : null;
    if (state.round) {
      state.round.members = Array.isArray(state.round.members)
        ? state.round.members
        : Object.values(state.round.members || {});
      state.round.finished = Object.keys(cache.official35?.[state.round.id] || {});
    }
    state.chatPaused = cache.control?.chatPaused === true;
    state.closed = cache.control?.closed === true;
    state.finalResults = cache.control?.awards35?.edition === 5 ? cache.control.awards35 : null;
    state.travel = cache.control?.travel || null;
    state.ribbons = plain(cache.ribbons || {});

    state.chat = Object.values(cache.chat || {})
      .sort((a, b) => a.time - b.time)
      .slice(-50);
    state.ornaments = Object.values(cache.ornaments || {})
      .sort((a, b) => a.time - b.time)
      .slice(-120);
    return identifyHost(state);
  }
  function snapshot() {
    const view = visibleState(currentState(), now());
    // Keep disconnected profiles out of gameplay, but keep their seats visible to the host.
    if (meta.creatorId === id)
      view.connections = Object.values(cache.players)
        .filter((p) => p?.id)
        .map((p) => ({
          id: p.id,
          name: p.name,
          count: Object.keys(cache.presence[p.id] || {}).length,
        }));
    return view;
  }
  function emit() {
    if (!ready || closed || emitTimer) return;
    emitTimer = setTimeout(() => {
      emitTimer = null;
      if (!closed) onState(snapshot());
    }, 32);
  }
  function networkError(error) {
    // A rejected stale action is not a lost transport. Only .info/connected
    // controls online status, so a permission rejection cannot lock every send.
    if (!closed && !online) onStatus('reconnecting');
    return failure(error);
  }
  async function writePlayer(next, release = []) {
    const started = epoch;
    const patch = changes(localPlayer, next);
    // Area/seat/attempt changes become authoritative only after persistence.
    // Movement uses its own explicitly optimistic, coalesced path below.
    const owned = release.filter(([kind, index]) => index != null && cache[kind][index] === id);
    if (owned.length) {
      // Publish the move and free this visitor's seat and admission together.
      // Another device must never see the plaza arrival while the church is full.
      const fields = Object.fromEntries(
        Object.entries(patch).map(([field, value]) => [`players/${id}/${field}`, value]),
      );
      for (const [kind, index] of owned) fields[`${kind}/${index}`] = null;
      await sdk.update(at(), fields);
    } else if (Object.keys(patch).length) await sdk.update(playerRef, patch);
    checkConnection(started);
    for (const [kind, index] of owned) {
      const key = `${kind}/${index}`;
      claims
        .get(key)
        ?.cancel()
        .catch(() => {});
      claims.delete(key);
      if (cache[kind][index] === id) delete cache[kind][index];
    }
    localPlayer = plain(next);
    cache.players[id] = plain(localPlayer);
    emit();
  }
  async function flushMovement() {
    clearTimeout(moveTimer);
    moveTimer = null;
    if (!Object.keys(pendingMovement).length || closed) return activeMove;
    const patch = pendingMovement;
    pendingMovement = {};
    const pending = sdk.update(playerRef, patch);
    activeMove = pending.catch(() => {});
    await pending;
  }
  async function releaseClaim(kind, index) {
    if (index == null) return;
    const key = `${kind}/${index}`;
    const registration = claims.get(key);
    const ref = at(key);
    await sdk.runTransaction(ref, (owner) => (owner === id ? null : undefined), {
      applyLocally: false,
    });
    if (registration !== claims.get(key)) return;
    // A disconnect may occur between the transaction and its acknowledgement.
    // Never hold the action queue hostage to a late cancel acknowledgement.
    registration?.cancel().catch(() => {});
    claims.delete(key);
    if (cache[kind][index] === id) delete cache[kind][index];
  }
  async function claim(kind, index) {
    const started = epoch;
    const ref = at(`${kind}/${index}`);
    const result = await sdk.runTransaction(
      ref,
      (owner) => (!owner || owner === id ? id : undefined),
      { applyLocally: false },
    );
    if (!result.committed) return false;
    checkConnection(started);
    const disconnected = sdk.onDisconnect(ref);
    try {
      await disconnected.remove();
    } catch (error) {
      await releaseClaim(kind, index).catch(() => {});
      throw error;
    }
    checkConnection(started);
    claims.set(`${kind}/${index}`, disconnected);
    cache[kind][index] = id;
    return true;
  }
  async function churchSlot() {
    // Distribute simultaneous host travel across slots instead of having
    // every phone contend for slot zero, then one, and so on.
    const memberIds = Object.keys(cache.control?.travel?.memberIds || {}).sort();
    const offset = Math.max(0, memberIds.indexOf(id));
    for (let n = 0; n < 30; n++) {
      const i = (offset + n) % 30;
      if (cache.churchSlots[i] && cache.churchSlots[i] !== id) continue;
      if (await claim('churchSlots', i)) return i;
    }
    throw Error('예배당 30명이 모두 모였어요. 자리가 나면 입장할 수 있어요.');
  }
  async function applyPendingTravel() {
    const started = epoch;
    const travel = cache.control?.travel;
    if (
      closed ||
      !online ||
      !travel?.memberIds?.[id] ||
      travel.id === localPlayer.travelId ||
      now() > travel.expiresAt
    )
      return;
    // Each client moves only its own player and reserves its own admission slot.
    await run('enterArea', { area: travel.area });
    checkConnection(started);
    await writePlayer({ ...localPlayer, travelId: travel.id, game: null });
  }
  async function run(type, payload) {
    const started = epoch;
    if (closed) throw Error('광장을 떠났어요.');
    if (!online) throw Error('연결을 다시 확인하고 있어요. 잠시 뒤 눌러 주세요.');
    if ((type === 'finish' || type === 'finishAttempt') && !isArcade(payload.gameId))
      throw Error('도전 종목을 다시 골라 주세요.');
    if (type === 'ribbonCollect' && payload.position) {
      await run('move', {
        x: payload.position.x,
        y: payload.position.y,
        direction: payload.position.direction,
        area: payload.area || localPlayer.area,
      });
    }
    if (type !== 'move' && type !== 'gameMove') await flushMovement();
    checkConnection(started);
    let state = currentState();
    const before = plain(localPlayer);
    if (type === 'ribbonCollect') {
      applyAction(state, id, type, payload, now());
      const note = state.ribbons[id][payload.ribbonId];
      const result = await sdk.runTransaction(
        at(`ribbons/${id}/${payload.ribbonId}`),
        (existing) => (existing ? undefined : plain(note)),
        { applyLocally: false },
      );
      (cache.ribbons[id] ||= {})[payload.ribbonId] = result.snapshot.val() || note;
      emit();
      return;
    }

    if (type === 'move' || type === 'gameMove') {
      applyAction(state, id, type, payload, now());
      const next = state.players.find((p) => p.id === id);
      Object.assign(pendingMovement, changes(localPlayer, next));
      localPlayer = plain(next);
      cache.players[id] = plain(localPlayer);
      emit();
      if (!moveTimer) moveTimer = setTimeout(() => flushMovement().catch(networkError), 250);
      return;
    }
    if (type === 'enterArea' && payload.area === 'church' && before.area !== 'church') {
      const slot = await churchSlot();
      try {
        state = currentState();
        applyAction(state, id, type, payload, now());
        const next = state.players.find((p) => p.id === id);
        next.churchSlot = slot;
        await writePlayer(next);
      } catch (error) {
        if (started === epoch) await releaseClaim('churchSlots', slot);
        throw error;
      }
      return;
    }
    if (type === 'seat') {
      if (before.area !== 'church') throw Error('예배당에서 자리를 골라 주세요.');
      if (!Number.isInteger(payload.seat) || payload.seat < 0 || payload.seat > 29)
        throw Error('자리를 다시 골라 주세요.');
      if (!(await claim('seats', payload.seat))) throw Error('다른 친구가 앉은 자리예요.');
      try {
        state = currentState();
        applyAction(state, id, type, payload, now());
        await writePlayer(state.players.find((p) => p.id === id));
        if (before.seat != null && before.seat !== payload.seat)
          await releaseClaim('seats', before.seat);
      } catch (error) {
        if (started === epoch && before.seat !== payload.seat)
          await releaseClaim('seats', payload.seat);
        throw error;
      }
      return;
    }
    if (
      ['start', 'end', 'publishResults', 'hostTravel', 'pauseChat', 'closeEvent'].includes(type)
    ) {
      if (type === 'hostTravel') {
        const [players, presence] = await Promise.all([
          sdk.get(at('players')),
          sdk.get(at('presence')),
        ]);
        checkConnection(started);
        cache.players = players.val() || {};
        cache.presence = presence.val() || {};
      }
      let error;
      const result = await sdk.runTransaction(
        at('control'),
        (control) => {
          try {
            const draft = currentState();
            draft.round = isArcade(control?.round?.gameId)
              ? {
                  ...plain(control.round),
                  finished: Object.keys(cache.official35?.[control.round.id] || {}),
                }
              : null;
            draft.finalResults = control?.awards35?.edition === 5 ? control.awards35 : null;
            draft.chatPaused = control?.chatPaused === true;
            draft.closed = control?.closed === true;
            draft.travel = control?.travel || null;
            applyAction(draft, id, type, payload, now());
            if (draft.round)
              draft.round.memberIds = Object.fromEntries(
                draft.round.members.map((member) => [member, true]),
              );
            return plain({
              round: draft.round,
              // Preserve pre-3.5 published results without including them in current awards.
              finalResults: control?.finalResults ?? null,
              awards35: draft.finalResults,
              chatPaused: draft.chatPaused,
              closed: draft.closed,
              travel: draft.travel,
            });
          } catch (err) {
            error = err;
            return undefined;
          }
        },
        { applyLocally: false },
      );
      if (!result.committed) throw error || Error('진행 상태를 다시 확인해 주세요.');
      checkConnection(started);
      cache.control = result.snapshot.val() || {};
      if (type === 'hostTravel') await applyPendingTravel();
      emit();
      return;
    }
    if (type === 'finish' || type === 'finishAttempt') {
      // Read the attempt/round before applying shared validation. A browser's
      // stale screen cannot finish a newly opened round or another attempt.
      if (type === 'finish') cache.control = (await sdk.get(at('control'))).val() || {};
      else {
        const stored = (await sdk.get(playerRef)).val();
        checkConnection(started);
        localPlayer.attempt = stored?.attempt || null;
      }
      checkConnection(started);
      state = currentState();
      const recordId = type === 'finish' ? payload.roundId : payload.attemptId;
      if (!/^[a-f0-9]{24}$/.test(recordId || ''))
        throw Error('기록을 남길 도전을 다시 시작해 주세요.');
      // The immutable, room-scoped entry is authoritative. The personal record
      // below is a retryable projection. Never turn a personal attempt into an award.
      if (type === 'finish') {
        const draft = plain(state);
        applyAction(draft, id, type, payload, now());
        const item = draft.officialResults?.[recordId]?.[id];
        if (!item) throw Error('공식 경기 기록을 확인하세요.');
        const receipt = await sdk.runTransaction(
          at('official35/' + recordId + '/' + id),
          (v) => (v ? undefined : item),
          { applyLocally: false },
        );
        const saved = receipt.snapshot.val();
        if (!saved) throw Error('공식 기록을 확인할 수 없어요.');
        (cache.official35[recordId] ??= {})[id] = saved;
        payload = saved;
        emit();
      }
      let recordError;
      const result = await sdk.runTransaction(
        recordRef,
        (entry) => {
          if (entry?.completed?.[recordId]) return entry;
          try {
            const draft = plain(state);
            draft.scores = entry ? [entry] : [];
            if (type === 'finish')
              updateBestRecord(draft, localPlayer, payload, recordId, payload.at);
            else applyAction(draft, id, type, payload, now());
            const score = draft.scores.find((p) => p.id === id);
            if (!score) throw Error('경기 기록을 확인해 주세요.');
            score.completed = { ...entry?.completed, [recordId]: true };
            return plain(score);
          } catch (error) {
            recordError = error;
            return undefined;
          }
        },
        { applyLocally: false },
      );
      if (!result.committed)
        throw recordError || Error('기록을 저장하지 못했어요. 다시 눌러 주세요.');
      checkConnection(started);
      cache.records[id] = result.snapshot.val();
      if (type !== 'finish') {
        const next = plain(localPlayer);
        if (next.attempt?.id === recordId) next.attempt.finished = true;
        await writePlayer(next);
      }
      emit();
      return;
    }
    applyAction(state, id, type, payload, now());
    if (type === 'chat' || type === 'ornament') {
      const key = type === 'chat' ? 'chat' : 'ornaments';
      const item = state[key].at(-1);
      const ref = sdk.push(at(key));
      item.id = ref.key;
      // Order messages by receipt on the same clock. A slow handshake can
      // skew each client's .info/serverTimeOffset in opposite directions.
      // Keep the resolved timestamp delivered by onValue in the local cache.
      if (type === 'chat') await sdk.set(ref, { ...plain(item), time: sdk.serverTimestamp() });
      else {
        await sdk.set(ref, plain(item));
        cache[key][ref.key] = item;
      }
      emit();
      return;
    }
    const next = state.players.find((p) => p.id === id);
    if (type === 'enterArea' && payload.area !== 'church') next.churchSlot = null;
    if (type === 'profile' && cache.records[id]) {
      const playerPatch = changes(localPlayer, next);
      const patch = Object.fromEntries(
        Object.entries(playerPatch).map(([field, value]) => [`players/${id}/${field}`, value]),
      );
      patch[`records/${id}/name`] = next.name;
      patch[`records/${id}/color`] = next.color;
      // Update both public appearances together. A failed record validation
      // must not leave the avatar committed while its editor shows an error.
      await sdk.update(at(), patch);
      checkConnection(started);
      cache.players[id] = localPlayer = plain(next);
      Object.assign(cache.records[id], { name: next.name, color: next.color });
      emit();
      return;
    }
    const release = [];
    const leaving = type === 'enterArea' && payload.area !== 'church';
    if (type === 'stand' || leaving) release.push(['seats', before.seat]);
    if (leaving) release.push(['churchSlots', before.churchSlot]);
    await writePlayer(next, release);
  }

  for (const key of initialKeys) {
    unsubscribers.push(
      sdk.onValue(
        at(key),
        (snapshot) => {
          cache[key] = snapshot.val() || {};
          if (key === 'control' || key === 'churchSlots')
            queue = queue.then(() => applyPendingTravel()).catch(networkError);
          emit();
        },
        networkError,
      ),
    );
  }
  for (const [key, limit] of [
    ['chat', 50],
    ['ornaments', 120],
  ]) {
    const limited = sdk.query(at(key), sdk.orderByKey(), sdk.limitToLast(limit));
    unsubscribers.push(
      sdk.onValue(
        limited,
        (snapshot) => {
          cache[key] = snapshot.val() || {};
          emit();
        },
        networkError,
      ),
    );
  }
  let reconnecting = Promise.resolve(),
    confirm,
    rejectFirst;
  const firstJoin = new Promise((resolve, reject) => {
    confirm = resolve;
    rejectFirst = reject;
  });
  unsubscribers.push(
    sdk.onValue(
      sdk.ref(db, '.info/connected'),
      (snapshot) => {
        if (closed) return;
        const current = ++epoch;
        if (!snapshot.val()) {
          online = false;
          queue = activeMove = reconnecting = Promise.resolve();
          claims.clear();
          clearTimeout(moveTimer);
          moveTimer = null;
          pendingMovement = {};
          if (hasConnected) onStatus('reconnecting');
          return;
        }
        reconnecting = reconnecting
          .then(async () => {
            if (closed || current !== epoch) return;
            await sdk.onDisconnect(presenceRef).remove();
            if (closed || current !== epoch) return;
            await sdk.set(presenceRef, true);
            if (closed || current !== epoch) return;
            (cache.presence[id] ||= {})[connectionId] = true;
            // Server disconnect hooks released any chairs and church admission slots.
            // Reconnect safely in the plaza instead of showing an unreserved seat.
            if (hasConnected && localPlayer.area === 'church') {
              const draft = currentState();
              draft.players.find((p) => p.id === id).area = 'church';
              applyAction(draft, id, 'enterArea', { area: 'plaza' }, now());
              const next = draft.players.find((p) => p.id === id);
              next.churchSlot = null;
              await writePlayer(next);
              claims.clear();
            }
            if (closed || current !== epoch) return;
            online = true;
            hasConnected = true;
            await applyPendingTravel();
            if (closed || current !== epoch) return;
            onStatus('online');
            confirm();
            emit();
          })
          .catch((error) => {
            if (closed || current !== epoch) return;
            if (!ready) rejectFirst(error);
            else networkError(error);
          });
      },
      (error) => (ready ? networkError(error) : rejectFirst(error)),
    ),
  );

  function pageHide(event) {
    if (!event.persisted) close();
  }
  window.addEventListener('pagehide', pageHide);
  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(moveTimer);
    clearTimeout(initialTimer);
    clearTimeout(emitTimer);
    party?.close();
    for (const stop of unsubscribers) stop();
    window.removeEventListener('pagehide', pageHide);
    if (localPlayer) sdk.remove(presenceRef).catch(() => {});
    if (
      localPlayer &&
      Object.keys(cache.presence[id] || {}).filter((key) => key !== connectionId).length === 0
    ) {
      releaseClaim('seats', localPlayer.seat).catch(() => {});
      releaseClaim('churchSlots', localPlayer.churchSlot).catch(() => {});
    }
  }
  await firstJoin;
  guard.throwIfAborted();
  const initialState = snapshot();
  if (!initialState.players.some((p) => p.id === id) || (createEvent && initialState.hostId !== id))
    throw Error('입장 상태를 확인할 수 없어요. 다시 시도해 주세요.');
  party = firebaseParty({ sdk, at, id, connectionId, host: meta.creatorId === id, now });
  // App obtains the returned id before its first state render.
  initialTimer = setTimeout(() => {
    ready = true;
    emit();
  }, 0);
  return {
    id,
    mode: 'firebase',
    initialState,
    restoredProfile: previous ? { name: localPlayer.name, ...normalizeLook(localPlayer) } : null,
    persistentAuth,
    party,
    close,
    async send(type, payload = {}) {
      if (closed || !online) return failure(Error('마을에 다시 연결 중이에요.'));
      const queuedAt = epoch;
      const task = queue.then(() => {
        checkConnection(queuedAt);
        return run(type, payload);
      });
      queue = task.catch(() => {});
      try {
        await withDeadline(null, () => task, 9000);
        return { ok: true };
      } catch (error) {
        return failure(error);
      }
    },
  };
}
