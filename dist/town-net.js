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
import { EVENT_ROOM } from './room-entry.js';
import { firebaseConfigured } from './firebase-config.js';

export function townBackend(address = globalThis.document?.baseURI || '') {
  if (firebaseConfigured()) return 'firebase';
  const url = new URL(address);
  return url.protocol === 'file:' || /(^|\.)github\.io$/i.test(url.hostname) ? 'preview' : 'server';
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const cleanRoom = (value) =>
  cleanText(value || 'christmas', 48).replace(/[^\p{L}\p{N}_-]/gu, '-') || 'christmas';
function readSession(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeSession(key, value) {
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
function rehearsal({ room, profile, onState, onStatus, identity, solo = false }) {
  const id = identity.value || makeKey();
  const key = solo ? 'christmas-town:solo:v1:' + id : 'christmas-town:rehearsal:v1:' + room;
  identity.set(id);
  let fallback = freshState(),
    closed = false,
    bus;
  try {
    if (!solo) bus = new BroadcastChannel(key);
  } catch {}
  const read = () => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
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
  async function edit(change) {
    const work = () => {
      const state = clean(read());
      change(state);
      identifyHost(state);
      fallback = state;
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch {}
      bus?.postMessage(true);
      if (!closed) onState(visibleState(state));
    };
    if (navigator.locks) await navigator.locks.request(key, work);
    else work();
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
  const init = setTimeout(() => {
    if (!closed) {
      onStatus(solo ? 'solo' : 'local');
      edit((state) => {
        setAppearance(upsert(state), profile);
        applyAction(state, id, 'profile', profile);
      }).catch(() => {});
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
}) {
  room = cleanRoom(room);
  if (solo) {
    const identity = await claimIdentity('christmas-town:solo:identity');
    return rehearsal({ room, profile, onState, onStatus, identity, solo: true });
  }
  const backend = townBackend();
  if (backend === 'firebase') {
    const { connectFirebaseTown } = await import('./firebase-net.js');
    return connectFirebaseTown({ room, createEvent, profile, onState, onStatus });
  }
  if (backend === 'preview')
    throw Error('함께 모이는 기능을 준비하고 있어요. 먼저 혼자 둘러보기를 즐겨 주세요.');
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
    try {
      const response = await post(
        'join',
        { profile: latestProfile, ...(createEvent ? { createEvent } : {}) },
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
    }
  }
  let initial;
  try {
    initial = await join();
  } catch (error) {
    identity.close();
    if (EVENT_ROOM.test(room)) {
      if (error.staticOnly || ['TypeError', 'AbortError'].includes(error.name))
        throw Error('행사 서버에 연결할 수 없어요. 서버 실행 상태와 Wi-Fi 연결을 확인하세요.');
      throw error;
    }
    if (!error.staticOnly && !['TypeError', 'AbortError'].includes(error.name)) throw error;
    const localIdentity = await claimIdentity(sessionKey + ':local');
    return rehearsal({ room, profile, onState, onStatus, identity: localIdentity });
  }
  const id = initial.id;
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
    moveBusy = false;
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
    moveBusy = true;
    await action(item.type, item.payload);
    moveBusy = false;
    if (queuedMove && !closed) moveTimer = setTimeout(flushMove, 80);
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
    close() {
      shutdown(true);
    },
    async send(type, payload = {}) {
      if (closed || (everConnected && !connected))
        return failed(Error('광장에 다시 연결 중이에요.'));
      if (type === 'profile') latestProfile = { ...latestProfile, ...payload };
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
