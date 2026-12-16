import { hallClient } from './party-relay.js';
import {
  applyAction,
  cleanText,
  freshState,
  identifyHost,
  makeKey,
  newPlayer,
  peerLifetime,
  setAppearance,
  visibleState,
} from './room-core.js';
import { isArcade } from './score-rules.js';
import { EVENT_ROOM, isLanHost } from './room-entry.js';
import { BACKEND, PROTOCOL_VERSION, firebaseConfigured } from './firebase-config.js';

export function townBackend(address = globalThis.document?.baseURI || '') {
  const url = new URL(address);
  if (BACKEND === 'solo' || !['http:', 'https:'].includes(url.protocol)) return 'preview';
  if (url.searchParams.get('via') === 'peer') return 'peer';
  if (url.searchParams.get('via') === 'firebase')
    return firebaseConfigured() ? 'firebase' : 'preview';
  if (BACKEND === 'server' || (BACKEND === 'auto' && isLanHost(url.hostname))) return 'server';
  if (firebaseConfigured()) return 'firebase';
  if (BACKEND === 'firebase') return 'preview';
  return /(^|\.)github\.io$/i.test(url.hostname) ? 'peer' : 'server';
}

export async function getEventInfo(room, { signal } = {}) {
  if (!EVENT_ROOM.test(room)) throw Error('초대 코드를 확인해 주세요.');
  const backend = townBackend();
  if (backend === 'firebase') {
    const { getFirebaseEventInfo } = await import('./firebase-net.js');
    return getFirebaseEventInfo(room, signal);
  }
  if (backend === 'peer') {
    const { getPeerEventInfo } = await import('./peer-net.js');
    return getPeerEventInfo(room, signal);
  }
  if (backend !== 'server') throw Error('아직 Firebase가 연결되지 않았어요.');
  const result = await fetch(new URL('./api/town/' + room + '/meta', document.baseURI), {
    signal: signal || AbortSignal.timeout(7500),
    cache: 'no-store',
  });
  const data = await result.json().catch(() => null);
  if (!data?.name || !result.ok)
    throw Error(data?.error || '모임을 찾지 못했어요. 진행자에게 초대 코드를 확인해 주세요.');
  if (data.protocol !== PROTOCOL_VERSION)
    throw Error('마을 버전이 달라요. 최신 주소로 다시 열어 주세요.');
  return { name: data.name };
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const cleanRoom = (value) => cleanText(value, 48);
const volatileSessions = new Map();
function readSession(key) {
  if (volatileSessions.has(key)) return volatileSessions.get(key);
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeSession(key, value) {
  volatileSessions.set(key, value);
  try {
    sessionStorage.setItem(key, value);
  } catch {}
}
const failed = (error) => ({ ok: false, error: error?.message || '광장과 연결할 수 없어요.' });

// Duplicating a browser tab can also duplicate its sessionStorage. Give the new
// tab a fresh player while preserving a player's identity across real reloads.
async function claimIdentity(key) {
  let remembered = null,
    rememberedTab = null;
  try {
    remembered = localStorage.getItem(key + ':remembered');
    rememberedTab = localStorage.getItem(key + ':remembered-tab');
  } catch {}
  let identity = readSession(key) || remembered;
  let tabMarker = readSession(key + ':tab') || rememberedTab || makeKey();
  let remember = !remembered || identity === remembered;
  let bus = null;
  try {
    bus = new BroadcastChannel('christmas-town:identity');
  } catch {}
  if (bus && identity) {
    let inUse = false;
    bus.onmessage = (event) => {
      if (event.data?.key === key && event.data?.active === tabMarker) inUse = true;
    };
    bus.postMessage({ key, query: tabMarker });
    await delay(75);
    if (inUse) {
      identity = null;
      tabMarker = makeKey();
      remember = false;
    }
  }
  writeSession(key + ':tab', tabMarker);
  if (bus)
    bus.onmessage = (event) => {
      if (identity && event.data?.key === key && event.data?.query === tabMarker)
        bus.postMessage({ key, active: tabMarker });
    };
  return {
    get value() {
      return identity;
    },
    set(value) {
      identity = value;
      writeSession(key, value);
      if (remember) {
        try {
          localStorage.setItem(key + ':remembered', value);
          localStorage.setItem(key + ':remembered-tab', tabMarker);
        } catch {}
      }
    },
    close() {
      bus?.close();
    },
  };
}
async function rehearsal({ room, profile, onState, onStatus, identity, solo = false }) {
  const id = identity.value || makeKey();
  const key = solo ? 'christmas-town:solo:v1:' + id : 'christmas-town:rehearsal:v1:' + room;
  identity.set(id);
  let fallback = freshState(),
    closed = false,
    memoryOnly = false,
    bus;
  try {
    if (!solo) bus = new BroadcastChannel(key);
  } catch {}
  const read = () => {
    if (memoryOnly) return fallback;
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const prior = JSON.parse(raw);
        if (Array.isArray(prior?.players) && Array.isArray(prior?.scores))
          return { ...freshState(), ...prior };
      }
    } catch {}
    return fallback;
  };
  function clean(state) {
    state.players = state.players.filter(
      (p) => (!solo || p.id === id) && Date.now() - p.lastSeen < peerLifetime,
    );
    if (!state.players.length || !isArcade(state.round?.gameId)) state.round = null;
    return identifyHost(state);
  }
  async function edit(change, notify = true) {
    const work = () => {
      const state = clean(read());
      change(state);
      identifyHost(state);
      fallback = state;
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch {
        memoryOnly = true;
      }
      bus?.postMessage(true);
      if (!closed && notify) onState(visibleState(state));
    };
    let acquired = false;
    try {
      if (navigator.locks) {
        await navigator.locks.request(key, () => {
          acquired = true;
          work();
        });
        return;
      }
    } catch (error) {
      if (acquired || error.name !== 'SecurityError') throw error;
    }
    work();
  }
  const upsert = (state) => {
    let p = state.players.find((p) => p.id === id);
    if (!p) {
      p = newPlayer(id, profile);
      state.players.push(p);
    }
    p.lastSeen = Date.now();
    return p;
  };
  const refresh = () => {
    if (!closed) onState(visibleState(clean(read())));
  };
  const stored = (e) => {
    if (e.key === key) refresh();
  };
  if (bus) bus.onmessage = refresh;
  window.addEventListener('storage', stored);
  const timer = setInterval(() => {
    if (!closed) edit(upsert).catch(() => {});
  }, 6500);
  await edit((state) => {
    setAppearance(upsert(state), profile);
    applyAction(state, id, 'profile', profile);
  }, false);
  const init = setTimeout(() => {
    if (!closed) {
      onStatus(solo ? 'solo' : 'local');
      onState(visibleState(fallback));
    }
  }, 0);
  function close() {
    if (closed) return;
    closed = true;
    clearInterval(timer);
    clearTimeout(init);
    window.removeEventListener('storage', stored);
    window.removeEventListener('pagehide', hide);
    // Explicit exits release the host role immediately in rehearsal.
    edit((state) => {
      state.players = state.players.filter((p) => p.id !== id);
    }).finally(() => bus?.close());
    identity.close();
  }
  function hide(event) {
    if (!event.persisted) close();
  }
  window.addEventListener('pagehide', hide);
  return {
    id,
    mode: solo ? 'solo' : 'local',
    initialState: visibleState(fallback),
    close,
    async send(type, payload) {
      if (closed) return failed(Error('광장을 떠났어요.'));
      try {
        await edit((state) => {
          upsert(state);
          identifyHost(state);
          // A tap may finish the walk before the next coalesced movement packet.
          if (type === 'ribbonCollect' && payload?.position) {
            applyAction(state, id, 'move', { ...payload.position, area: payload.area });
          }
          applyAction(state, id, type, payload);
        });
        return { ok: true };
      } catch (error) {
        return failed(error);
      }
    },
  };
}

export async function connectTown({
  room,
  createEvent = null,
  solo = false,
  profile = {},
  onState = () => {},
  onStatus = () => {},
  signal,
}) {
  room = cleanRoom(room);
  if (solo) {
    const identity = await claimIdentity('christmas-town:solo:identity');
    return rehearsal({ room, profile, onState, onStatus, identity, solo: true });
  }
  const backend = townBackend();
  if (backend === 'firebase') {
    const { connectFirebaseTown } = await import('./firebase-net.js');
    return connectFirebaseTown({ room, createEvent, profile, onState, onStatus, signal });
  }
  if (backend === 'preview')
    throw Error('함께 모이는 기능을 준비하고 있어요. 먼저 혼자 둘러보기를 즐겨 주세요.');
  if (!EVENT_ROOM.test(room)) throw Error('초대 코드가 올바른지 확인해 주세요.');
  if (backend === 'peer') {
    const { connectPeerTown } = await import('./peer-net.js');
    const identity = await claimIdentity('christmas-town:peer:v1:' + room);
    try {
      return await connectPeerTown({
        room,
        createEvent,
        identity,
        profile,
        onState,
        onStatus,
        signal,
      });
    } catch (error) {
      identity.close();
      throw error;
    }
  }
  const base = new URL('./api/town/' + encodeURIComponent(room) + '/', document.baseURI);
  const sessionKey = 'christmas-town:session:v1:' + base.href;
  const identity = await claimIdentity(sessionKey);
  // Keep the same bearer if a successful create response is lost in transit.
  if (createEvent && !identity.value) {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    identity.set(
      btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, ''),
    );
  }
  let closed = false,
    state,
    cancelStream,
    latestProfile = { ...profile };
  let connected = false,
    everConnected = false;
  const headers = () => (identity.value ? { Authorization: 'Bearer ' + identity.value } : {});
  const post = async (name, body, options = {}) =>
    fetch(new URL(name, base), {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', ...headers() },
      body: JSON.stringify(body),
      ...options,
    });
  async function join() {
    const stop = new AbortController();
    const timeout = setTimeout(() => stop.abort(), 6000);
    const cancel = () => stop.abort();
    if (signal?.aborted) cancel();
    signal?.addEventListener('abort', cancel, { once: true });
    try {
      const response = await post(
        'join',
        {
          profile: latestProfile,
          protocol: PROTOCOL_VERSION,
          ...(createEvent ? { createEvent } : {}),
        },
        { signal: stop.signal },
      );
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.token || !json?.state) {
        const error = Error(json?.error || '광장 서버가 응답하지 않아요.');
        error.staticOnly =
          [404, 405, 501].includes(response.status) || (response.ok && !json?.token);
        throw error;
      }
      identity.set(json.token);
      state = json.state;
      return json;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', cancel);
    }
  }
  let initial;
  try {
    initial = await join();
  } catch (error) {
    identity.close();
    if (error.staticOnly || ['TypeError', 'AbortError'].includes(error.name))
      throw Error('행사 서버에 연결할 수 없어요. 서버 실행 상태와 Wi-Fi 연결을 확인하세요.');
    throw error;
  }
  const id = initial.id;
  const party = initial.state.event
    ? hallClient(async (request) => {
        if (!connected) return failed(Error('마을과 다시 연결 중이에요.'));
        const res = await post('journey', request, { signal: AbortSignal.timeout(8000) });
        return res.json();
      })
    : null;
  if (!state.players?.some((p) => p.id === id) || (createEvent && state.hostId !== id)) {
    identity.close();
    throw Error('내 입장을 확인하지 못했어요. 같은 코드로 다시 시도해 주세요.');
  }
  async function listen() {
    let retryTime = 400;
    while (!closed) {
      const stop = new AbortController();
      cancelStream = stop;
      try {
        const response = await fetch(new URL('events', base), {
          cache: 'no-store',
          headers: headers(),
          signal: stop.signal,
        });
        if (response.status === 401) {
          await join();
          if (!closed) onState(state);
          continue;
        }
        if (!response.ok || !response.body) throw Error('광장 연결이 끊겼어요.');
        const reader = response.body.getReader(),
          decoder = new TextDecoder();
        let buffered = '';
        connected = true;
        everConnected = true;
        retryTime = 400;
        onStatus('online');
        while (!closed) {
          const { value, done } = await reader.read();
          if (done) break;
          buffered += decoder.decode(value, { stream: true });
          let end;
          while ((end = buffered.indexOf('\n\n')) >= 0) {
            const frame = buffered.slice(0, end);
            buffered = buffered.slice(end + 2);
            if (!frame.startsWith('data: ')) continue;
            const message = JSON.parse(frame.slice(6));
            if (message.hall) {
              party?.receive(message.hall);
              if (!message.state) continue;
            }
            if (message.state) state = message.state;
            else if (message.changes) {
              const changed = new Map(message.changes.map((p) => [p.id, p]));
              state = {
                ...state,
                serverNow: message.serverNow,
                players: state.players.map((p) => changed.get(p.id) || p),
              };
            }
            if (!closed) onState(state);
          }
        }
      } catch {
        /* Rejoin the same authenticated session after a lost stream. */
      }
      if (closed) return;
      connected = false;
      onStatus('reconnecting');
      await delay(retryTime);
      retryTime = Math.min(4000, retryTime * 2);
    }
  }
  let queuedMove = null,
    gameSequence = Date.now() * 1000,
    moveTimer,
    moveBusy = null;
  async function action(type, payload) {
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 8000);
    try {
      const res = await post('action', { type, payload }, { signal: abort.signal });
      return await res.json().catch(() => failed(Error('서버가 응답하지 않아요.')));
    } catch (error) {
      return failed(error);
    } finally {
      clearTimeout(timeout);
    }
  }
  async function flushMove() {
    moveTimer = null;
    if (!queuedMove || closed || moveBusy) return;
    const item = queuedMove;
    queuedMove = null;
    moveBusy = action(item.type, item.payload);
    const result = await moveBusy;
    moveBusy = null;
    if (queuedMove && !closed) moveTimer = setTimeout(flushMove, 80);
    return result;
  }
  function hide(event) {
    if (!event.persisted) shutdown(false);
  }
  function shutdown(explicit) {
    if (closed) return;
    closed = true;
    window.removeEventListener('pagehide', hide);
    if (explicit) post('leave', {}, { keepalive: true }).catch(() => {});
    clearTimeout(moveTimer);
    cancelStream?.abort();
    identity.close();
  }
  window.addEventListener('pagehide', hide);
  setTimeout(() => {
    if (!closed) {
      onState(state);
      listen();
    }
  }, 0);
  return {
    id,
    mode: 'server',
    party,
    initialState: state,
    close() {
      shutdown(true);
    },
    async send(type, payload = {}) {
      if (closed || (everConnected && !connected))
        return failed(Error('광장에 다시 연결 중이에요.'));
      if (['ribbonCollect', 'enterArea', 'seat', 'stand'].includes(type)) {
        if (moveBusy) await moveBusy;
        clearTimeout(moveTimer);
        moveTimer = null;
        if (queuedMove) {
          const flushed = await flushMove();
          if (flushed && !flushed.ok) return flushed;
        }
      }
      if (type === 'profile') {
        const result = await action(type, payload);
        if (result.ok) latestProfile = { ...latestProfile, ...payload };
        return result;
      }
      if (type === 'ribbonCollect' && payload.position) {
        if (queuedMove?.type === 'move') queuedMove = null;
        const moved = await action('move', { ...payload.position, area: payload.area });
        if (!moved.ok) return moved;
        return action(type, { ribbonId: payload.ribbonId });
      }
      if (type === 'gameMove') payload = { ...payload, sequence: ++gameSequence };
      if (type === 'gameMove' && payload.status === 'left') {
        if (queuedMove?.type === 'gameMove') queuedMove = null;
        return action(type, payload);
      }
      if (type === 'move' || type === 'gameMove') {
        queuedMove = { type, payload };
        if (!moveTimer && !moveBusy) moveTimer = setTimeout(flushMove, 80);
        return { ok: true };
      }
      return action(type, payload);
    },
  };
}
