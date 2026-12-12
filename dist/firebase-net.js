import { firebaseConfig, firebaseConfigured } from './firebase-config.js';
import {
  applyAction,
  cleanText,
  freshState,
  identifyHost,
  makeKey,
  newPlayer,
  setAppearance,
  visibleState,
  PLAZA_ENTRY,
} from './room-core.js';
import { activeTotal, isArcade } from './score-rules.js';
import { EVENT_ROOM, roomName } from './room-entry.js';

// Official modular CDN SDK; no Cloud Functions, Cloud Run or paid backend.
const SDK_VERSION = '13.4.0';
let sdkPromise;
function loadSDK() {
  sdkPromise ||= Promise.all(
    ['app', 'auth', 'database'].map(
      (name) => import(`https://www.gstatic.com/firebasejs/${SDK_VERSION}/firebase-${name}.js`),
    ),
  ).then((parts) => Object.assign({}, ...parts));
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

// The injectable SDK argument is only used by the local adapter contract tests.
export async function connectFirebaseTown(
  { room, createEvent = null, profile = {}, onState = () => {}, onStatus = () => {} },
  injectedSDK,
) {
  if (!injectedSDK && !firebaseConfigured()) throw Error('온라인 모임 연결을 준비하고 있어요.');
  if (!/^[\p{L}\p{N}_-]{1,48}$/u.test(room || '')) throw Error('초대 코드를 확인해 주세요.');
  if (createEvent && !EVENT_ROOM.test(room)) throw Error('새 행사방의 초대 코드를 확인해 주세요.');
  const sdk = injectedSDK || (await loadSDK());
  const app =
    sdk.getApps().find((item) => item.name === 'christmas-town') ||
    sdk.initializeApp(firebaseConfig, 'christmas-town');
  const auth = sdk.getAuth(app);
  await sdk.setPersistence(auth, sdk.browserLocalPersistence);
  await auth.authStateReady();
  const user = auth.currentUser || (await sdk.signInAnonymously(auth)).user;
  const id = user.uid;
  const db = sdk.getDatabase(app);
  const path = `towns/${room}`;
  const at = (suffix = '') => sdk.ref(db, suffix ? `${path}/${suffix}` : path);
  const playerRef = at(`players/${id}`);
  const recordRef = at(`records/${id}`);
  const connectionId = makeKey();
  const presenceRef = at(`presence/${id}/${connectionId}`);
  const clockOffset = await new Promise((resolve, reject) => {
    let stop;
    stop = sdk.onValue(
      sdk.ref(db, '.info/serverTimeOffset'),
      (snapshot) => {
        resolve(Number(snapshot.val()) || 0);
        queueMicrotask(() => stop?.());
      },
      reject,
    );
  });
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
    candles: {},
    ribbons: {},
  };

  if (createEvent) {
    const name = roomName(createEvent.name);
    if (!name) throw Error('행사 이름을 입력해 주세요.');
    const created = await sdk.runTransaction(
      at('meta'),
      (current) => {
        if (!current) return { creatorId: id, name, createdAt: now() };
        return undefined;
      },
      { applyLocally: false },
    );
    // A lost create response can be retried without writing immutable metadata.
    if (!created.committed && created.snapshot.val()?.creatorId !== id)
      throw Error('이미 사용 중인 초대 코드예요. 새 모임을 만들어 주세요.');
  }
  const meta = (await sdk.get(at('meta'))).val();
  if (!meta?.creatorId)
    throw Error('이 초대 코드의 모임을 찾을 수 없어요. 호스트에게 코드를 확인해 주세요.');
  cache.meta = meta;
  await sdk.set(at(`members/${id}`), true);
  const initialKeys = [
    'players',
    'presence',
    'records',
    'control',
    'finished',
    'seats',
    'churchSlots',
    'candles',
    'ribbons',
  ];
  await Promise.all(
    initialKeys.map(async (key) => {
      cache[key] = (await sdk.get(at(key))).val() || {};
    }),
  );

  const previous = cache.players[id];
  const hasOtherTab = Object.keys(cache.presence[id] || {}).length > 0;
  localPlayer = previous ? plain(previous) : newPlayer(makeKey(), profile, now());
  localPlayer.id = id;
  if (!isArcade(localPlayer.attempt?.gameId)) delete localPlayer.attempt;
  if (!isArcade(localPlayer.game?.id)) delete localPlayer.game;
  if (!previous || !hasOtherTab) {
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
  localPlayer.joinedAt = now();
  localPlayer.emote = '';
  localPlayer.emoteUntil = 0;
  setAppearance(localPlayer, profile);
  await sdk.set(playerRef, plain(localPlayer));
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
    state.round = isArcade(cache.control?.round?.gameId) ? plain(cache.control.round) : null;
    if (state.round) {
      state.round.members = Array.isArray(state.round.members)
        ? state.round.members
        : Object.values(state.round.members || {});
      state.round.finished = Object.keys(cache.finished[state.round.id] || {});
    }
    state.finalResults = cache.control?.finalResults || null;
    state.travel = cache.control?.travel || null;
    state.ribbons = plain(cache.ribbons || {});
    state.candles = plain(cache.candles || {});
    state.chat = Object.values(cache.chat || {})
      .sort((a, b) => a.time - b.time)
      .slice(-50);
    state.ornaments = Object.values(cache.ornaments || {})
      .sort((a, b) => a.time - b.time)
      .slice(-120);
    return identifyHost(state);
  }
  function emit() {
    if (!ready || closed || emitTimer) return;
    emitTimer = setTimeout(() => {
      emitTimer = null;
      if (!closed) onState(visibleState(currentState(), now()));
    }, 32);
  }
  function networkError(error) {
    // A rejected stale action is not a lost transport. Only .info/connected
    // controls online status, so a permission rejection cannot lock every send.
    if (!closed && !online) onStatus('reconnecting');
    return failure(error);
  }
  async function writePlayer(next) {
    const patch = changes(localPlayer, next);
    // Area/seat/attempt changes become authoritative only after persistence.
    // Movement uses its own explicitly optimistic, coalesced path below.
    if (Object.keys(patch).length) await sdk.update(playerRef, patch);
    localPlayer = plain(next);
    cache.players[id] = plain(localPlayer);
    emit();
  }
  async function flushMovement() {
    clearTimeout(moveTimer);
    moveTimer = null;
    if (!Object.keys(pendingMovement).length || closed) return;
    const patch = pendingMovement;
    pendingMovement = {};
    await sdk.update(playerRef, patch);
  }
  async function releaseClaim(kind, index) {
    if (index == null) return;
    const key = `${kind}/${index}`;
    const ref = at(key);
    await sdk.runTransaction(ref, (owner) => (owner === id ? null : undefined), {
      applyLocally: false,
    });
    await claims.get(key)?.cancel();
    claims.delete(key);
    if (cache[kind][index] === id) delete cache[kind][index];
  }
  async function claim(kind, index) {
    const ref = at(`${kind}/${index}`);
    const result = await sdk.runTransaction(
      ref,
      (owner) => (!owner || owner === id ? id : undefined),
      { applyLocally: false },
    );
    if (!result.committed) return false;
    const disconnected = sdk.onDisconnect(ref);
    await disconnected.remove();
    claims.set(`${kind}/${index}`, disconnected);
    cache[kind][index] = id;
    return true;
  }
  async function churchSlot() {
    for (let i = 0; i < 30; i++) {
      if (cache.churchSlots[i] && cache.churchSlots[i] !== id) continue;
      if (await claim('churchSlots', i)) return i;
    }
    throw Error('예배당 30명이 모두 모였어요. 자리가 나면 입장할 수 있어요.');
  }
  async function applyPendingTravel() {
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
    await writePlayer({ ...localPlayer, travelId: travel.id, game: null });
  }
  async function run(type, payload) {
    if (closed) throw Error('광장을 떠났어요.');
    if (!online) throw Error('연결을 다시 확인하고 있어요. 잠시 뒤 눌러 주세요.');
    if (type === 'ribbonCollect' && payload.position) {
      await run('move', {
        x: payload.position.x,
        y: payload.position.y,
        direction: payload.position.direction,
        area: payload.area || localPlayer.area,
      });
    }
    if (type !== 'move' && type !== 'gameMove') await flushMovement();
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
    if (type === 'candle') {
      applyAction(state, id, type, payload, now());
      if (!cache.candles[id]) {
        await sdk.runTransaction(at(`candles/${id}`), (lit) => (lit ? undefined : true), {
          applyLocally: false,
        });
        cache.candles[id] = true;
        emit();
      }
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
        await releaseClaim('churchSlots', slot);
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
        if (before.seat !== payload.seat) await releaseClaim('seats', payload.seat);
        throw error;
      }
      return;
    }
    if (type === 'start' || type === 'end' || type === 'publishResults' || type === 'hostTravel') {
      let error;
      const result = await sdk.runTransaction(
        at('control'),
        (control) => {
          try {
            const draft = currentState();
            draft.round = isArcade(control?.round?.gameId)
              ? {
                  ...plain(control.round),
                  finished: Object.keys(cache.finished[control.round.id] || {}),
                }
              : null;
            draft.finalResults = control?.finalResults?.edition === 3 ? control.finalResults : null;
            draft.travel = control?.travel || null;
            applyAction(draft, id, type, payload, now());
            if (draft.round)
              draft.round.memberIds = Object.fromEntries(
                draft.round.members.map((member) => [member, true]),
              );
            return plain({
              round: draft.round,
              finalResults: draft.finalResults,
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
        localPlayer.attempt = stored?.attempt || null;
      }
      state = currentState();
      const recordId = type === 'finish' ? payload.roundId : payload.attemptId;
      if (!/^[a-f0-9]{24}$/.test(recordId || ''))
        throw Error('기록을 남길 도전을 다시 시작해 주세요.');
      let recordError;
      const result = await sdk.runTransaction(
        recordRef,
        (entry) => {
          if (entry?.completed?.[recordId]) return entry;
          try {
            const draft = plain(state);
            draft.scores = entry ? [entry] : [];
            applyAction(draft, id, type, payload, now());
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
      cache.records[id] = result.snapshot.val();
      if (type === 'finish') {
        await sdk.set(at(`finished/${recordId}/${id}`), true);
        (cache.finished[recordId] ||= {})[id] = true;
      } else {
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
      await sdk.set(ref, plain(item));
      cache[key][ref.key] = item;
      emit();
      return;
    }
    const next = state.players.find((p) => p.id === id);
    if (type === 'enterArea' && payload.area !== 'church') next.churchSlot = null;
    await writePlayer(next);
    if (type === 'stand' || (type === 'enterArea' && payload.area !== 'church'))
      await releaseClaim('seats', before.seat);
    if (type === 'enterArea' && payload.area !== 'church')
      await releaseClaim('churchSlots', before.churchSlot);
    if (type === 'profile' && cache.records[id]) {
      await sdk.update(recordRef, { name: localPlayer.name, color: localPlayer.color });
      Object.assign(cache.records[id], { name: localPlayer.name, color: localPlayer.color });
    }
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
  let reconnecting = Promise.resolve();
  unsubscribers.push(
    sdk.onValue(
      sdk.ref(db, '.info/connected'),
      (snapshot) => {
        if (closed) return;
        if (!snapshot.val()) {
          online = false;
          onStatus('reconnecting');
          return;
        }
        reconnecting = reconnecting
          .then(async () => {
            if (closed) return;
            await sdk.onDisconnect(presenceRef).remove();
            if (closed) return;
            await sdk.set(presenceRef, true);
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
            online = true;
            hasConnected = true;
            await applyPendingTravel();
            onStatus('online');
            emit();
          })
          .catch(networkError);
      },
      networkError,
    ),
  );

  const pageHide = (event) => {
    if (!event.persisted) close();
  };
  window.addEventListener('pagehide', pageHide);
  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(moveTimer);
    clearTimeout(initialTimer);
    clearTimeout(emitTimer);
    for (const stop of unsubscribers) stop();
    window.removeEventListener('pagehide', pageHide);
    sdk.remove(presenceRef).catch(() => {});
    if (Object.keys(cache.presence[id] || {}).filter((key) => key !== connectionId).length === 0) {
      releaseClaim('seats', localPlayer.seat).catch(() => {});
      releaseClaim('churchSlots', localPlayer.churchSlot).catch(() => {});
    }
  }
  // App obtains the returned id before its first state render.
  initialTimer = setTimeout(() => {
    ready = true;
    emit();
  }, 0);
  return {
    id,
    mode: 'firebase',
    close,
    async send(type, payload = {}) {
      const task = queue.then(() => run(type, payload));
      queue = task.catch(() => {});
      try {
        await task;
        return { ok: true };
      } catch (error) {
        return failure(error);
      }
    },
  };
}
