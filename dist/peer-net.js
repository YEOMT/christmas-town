import { hallAuthority, hallClient } from './party-relay.js';
// GitHub Pages fallback. Only the host runs the room rules. The signalling
// service is never given profiles, game data, or the plain-text invite code.
import { PROTOCOL_VERSION } from './firebase-config.js';
import { roomName } from './room-entry.js';
import { applyAction, freshState, makeKey, newPlayer, visibleState } from './room-core.js';

const peerBundle = './assets/peer.module.js';
const networkError = '인터넷 모임에 연결할 수 없어요. 인터넷과 브라우저를 확인해 주세요.';
const missing = '모임을 찾지 못했어요. 진행자가 화면을 열어 두었는지와 초대 코드를 확인해 주세요.';
const blocked = '진행자와 연결되지 않아요. 다른 Wi-Fi나 모바일 데이터로 다시 시도해 주세요.';
const ended = '이미 마감된 모임이에요.';
const refused = (error) => ({ ok: false, error });
const lost = refused('진행자와 다시 연결 중이에요. 잠시 뒤 다시 시도해 주세요.');
const noncePattern = /^[a-f0-9]{24}$/;

async function digest(text) {
  if (!crypto.subtle) throw Error('보안 연결이 필요해요. HTTPS 초대 주소를 열어 주세요.');
  const data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(data)].map((n) => n.toString(16).padStart(2, '0')).join('');
}
const hostAddress = async (room) => 'ct-' + (await digest('christmas-town:' + room)).slice(0, 32);
const proof = (room, nonce) => digest('ct-owner:' + nonce + ':' + room);

function waitOpen(peer, target, signal) {
  return new Promise((resolve, reject) => {
    const fail = (e) => {
      const reason =
        e?.type === 'peer-unavailable'
          ? missing
          : e?.type === 'unavailable-id'
            ? '이미 사용 중인 코드예요. 모임 선택에서 다시 만들어 주세요.'
            : peer === target
              ? networkError
              : blocked;
      finish(Error(reason));
    };
    const open = () => finish();
    const timer = setTimeout(fail, 11000);
    function finish(error) {
      clearTimeout(timer);
      peer.off('error', fail);
      if (target !== peer) target.off('error', fail);
      target.off('close', fail);
      target.off('open', open);
      signal?.removeEventListener('abort', fail);
      if (error) reject(error);
      else resolve();
    }
    target.on('open', open);
    target.on('close', fail);
    peer.on('error', fail);
    if (target !== peer) target.on('error', fail);
    signal?.addEventListener('abort', fail, { once: true });
    if (signal?.aborted) fail();
    else if (target.open) open();
  });
}
async function openPeer(id, signal) {
  if (!window.RTCPeerConnection || !window.WebSocket)
    throw Error('이 브라우저는 인터넷 모임을 지원하지 않아요. Chrome이나 Safari에서 열어 주세요.');
  let peer;
  try {
    const { Peer } = await import(peerBundle);
    peer = new Peer(id, { secure: true, token: makeKey() });
    peer.on('call', (call) => call.close());
  } catch {
    throw Error(networkError);
  }
  try {
    await waitOpen(peer, peer, signal);
    return peer;
  } catch (e) {
    peer.destroy();
    throw e;
  }
}

// PeerJS's default ordered binary transport handles chunking larger snapshots.
// Encode the application payload once for an entire broadcast.
function transmit(conn, text) {
  if (!conn?.open) return false;
  try {
    conn.send(text);
    return true;
  } catch {
    conn.close();
    return false;
  }
}
function unpack(text, limit) {
  if (typeof text !== 'string' || text.length > limit) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function hostRoom(peer, { room, createEvent, profile, identity, onState, onStatus }) {
  const id = makeKey();
  const state = freshState();
  state.hostId = id;
  state.event = { name: roomName(createEvent.name), creatorId: id, protocol: PROTOCOL_VERSION };
  state.players.push(newPlayer(id, profile));
  const sessions = new Map();
  const changed = new Set();
  const party = hallClient(async (req) => authority.act(id, req));
  const authority = hallAuthority(state, (target) => {
    party.receive(structuredClone(authority.snapshot(id)));
    for (const s of sessions.values()) {
      const uid = s.player.id;
      if (s.conn && (!target || target === uid))
        transmit(s.conn, JSON.stringify({ hall: authority.snapshot(uid) }));
    }
  });
  party.receive(authority.snapshot(id));
  let closed = false,
    dirty = false,
    reconnectTimer;
  function publish() {
    if (closed || (!dirty && !changed.size)) return;
    const snapshot = visibleState(state);
    const frame = JSON.stringify(
      dirty
        ? { state: snapshot }
        : {
            serverNow: snapshot.serverNow,
            changed: snapshot.players
              .filter((p) => changed.has(p.id))
              .map(({ id, x, y, direction, game }) => ({ id, x, y, direction, game })),
          },
    );
    dirty = false;
    changed.clear();
    for (const session of sessions.values()) {
      if (session.conn) transmit(session.conn, frame);
    }
    // visibleState shares nested arrays with the authority. Hand the host UI
    // a detached snapshot so it can compare previous chat, rounds, etc.
    onState(structuredClone(snapshot));
  }
  function apply(player, type, payload) {
    if (closed) return refused('모임을 마쳤어요.');
    try {
      if (type === 'ribbonCollect' && payload?.position)
        applyAction(state, player, 'move', { ...payload.position, area: payload.area });
      applyAction(state, player, type, payload);
      if (type === 'move' || type === 'gameMove') changed.add(player);
      else dirty = true;
      return { ok: true };
    } catch (e) {
      return refused(e.message);
    }
  }
  function accept(conn) {
    let session,
      last = Date.now(),
      hits = 0,
      started = last;
    const timer = setInterval(() => {
      if (Date.now() - last > (session ? 32000 : 15000)) disconnect();
    }, 5000);
    const disconnect = () => {
      clearInterval(timer);
      if (session?.conn === conn) {
        session.conn = null;
        state.players = state.players.filter((p) => p.id !== session.player.id);
        dirty = true;
      }
      if (conn.open) conn.close();
    };
    conn.on('close', disconnect);
    conn.on('error', disconnect);
    conn.on('data', async (text) => {
      const req = unpack(text, 4096);
      if (!req || closed) return disconnect();
      last = Date.now();
      if (last - started > 1000) {
        hits = 0;
        started = last;
      }
      if (++hits > 100) return disconnect();
      const reply = (result) => transmit(conn, JSON.stringify({ ...result, answer: req.ask }));
      if (!Number.isSafeInteger(req.ask)) return disconnect();
      if (session?.conn === conn) {
        if (req.kind === 'hall') return reply(authority.act(session.player.id, req.request));
        if (req.kind === 'ping') return reply({ ok: true });
        if (req.kind !== 'act') return disconnect();
        return reply(apply(session.player.id, req.type, req.payload));
      }
      if (req.kind === 'hello' && noncePattern.test(req.nonce)) {
        return reply({ proof: await proof(room, req.nonce), protocol: PROTOCOL_VERSION });
      }
      if (req.room !== room) return disconnect();
      if (state.closed) return reply(refused(ended));
      if (req.kind === 'info') return reply({ ok: true, name: state.event.name });
      if (
        req.kind !== 'join' ||
        !noncePattern.test(req.token) ||
        typeof req.token !== 'string' ||
        !req.profile ||
        typeof req.profile !== 'object'
      )
        return disconnect();
      session = sessions.get(req.token);
      if (!session?.conn && state.players.length >= 30)
        return reply(refused('이 인터넷 모임은 진행자를 포함해 30명까지 입장할 수 있어요.'));
      if (!session) {
        if (sessions.size >= 200) return reply(refused('이 모임의 입장 정원을 초과했어요.'));
        session = { player: newPlayer(makeKey(), req.profile) };
        sessions.set(req.token, session);
      }
      const old = session.conn;
      session.conn = conn;
      const player = session.player;
      if (!old) {
        if (player.seat != null && state.players.some((p) => p.seat === player.seat))
          player.seat = null;
        state.players.push(player);
      } else old.close();
      applyAction(state, player.id, 'profile', req.profile);
      dirty = true;
      reply({
        ok: true,
        id: player.id,
        hall: authority.snapshot(player.id),
        state: visibleState(state),
      });
    });
  }
  peer.on('connection', accept);
  const ticker = setInterval(publish, 100);
  const warn = (e) => {
    if (!state.closed && !closed) {
      e.preventDefault();
      e.returnValue = true;
    }
  };
  function close() {
    if (closed) return;
    closed = true;
    clearInterval(ticker);
    clearTimeout(reconnectTimer);
    window.removeEventListener('beforeunload', warn);
    window.removeEventListener('pagehide', close);
    peer.destroy();
    identity.close();
  }
  window.addEventListener('beforeunload', warn);
  window.addEventListener('pagehide', close);
  // Losing the signalling socket need not interrupt active WebRTC games.
  peer.on('disconnected', () => {
    if (closed) return;
    onStatus('signaling');
    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(() => {
      if (!closed && peer.disconnected && !peer.destroyed) peer.reconnect();
    }, 2300);
  });
  peer.on('open', () => {
    if (!closed) onStatus('online');
  });
  onStatus('online');
  return {
    id,
    mode: 'peer',
    party,
    initialState: structuredClone(visibleState(state)),
    close,
    async send(type, payload = {}) {
      const reply = apply(id, type, payload);
      if (dirty) publish();
      return reply;
    },
  };
}

async function dial(room, signal) {
  const dest = await hostAddress(room);
  const peer = await openPeer('ct-guest-' + makeKey(), signal);
  peer.on('connection', (c) => c.close());
  let conn;
  try {
    conn = peer.connect(dest, { reliable: true, serialization: 'binary' });
    if (!conn) throw Error(blocked);
    await waitOpen(peer, conn, signal);
  } catch (e) {
    peer.destroy();
    throw e;
  }
  const pending = new Map();
  let number = 0;
  const channel = {
    closed: false,
    ask(kind, fields = {}) {
      if (channel.closed) return Promise.resolve(lost);
      const ask = ++number;
      return new Promise((resolve) => {
        const timer = setTimeout(close, 7000);
        pending.set(ask, (result) => {
          clearTimeout(timer);
          pending.delete(ask);
          resolve(result);
        });
        if (!transmit(conn, JSON.stringify({ ...fields, ask, kind }))) close();
      });
    },
    close,
  };
  function close() {
    if (channel.closed) return;
    channel.closed = true;
    signal?.removeEventListener('abort', close);
    for (const finish of pending.values()) finish(lost);
    peer.destroy();
    channel.ondrop?.();
  }
  conn.on('data', (text) => {
    const packet = unpack(text, 2_000_000);
    if (!packet) return close();
    if (packet.answer) pending.get(packet.answer)?.(packet);
    else channel.onframe?.(packet);
  });
  conn.on('error', close);
  conn.on('close', close);
  signal?.addEventListener('abort', close, { once: true });
  if (signal?.aborted) close();
  try {
    const nonce = makeKey();
    const hello = await channel.ask('hello', { nonce });
    if (hello.proof !== (await proof(room, nonce))) throw Error(blocked);
    if (hello.protocol !== PROTOCOL_VERSION)
      throw Error('마을 버전이 달라요. 최신 주소로 다시 열어 주세요.');
    return channel;
  } catch (e) {
    close();
    throw e;
  }
}

export async function getPeerEventInfo(room, signal) {
  const channel = await dial(room, signal);
  try {
    const answer = await channel.ask('info', { room });
    if (!answer.ok || !roomName(answer.name)) throw Error(answer.error || missing);
    return { name: roomName(answer.name) };
  } finally {
    channel.close();
  }
}

async function guestRoom({ room, identity, profile, onState, onStatus, signal }) {
  const token = identity.value || makeKey();
  identity.set(token);
  let current,
    id,
    state,
    timer,
    closed = false,
    retries = 0,
    retryController;
  const party = hallClient((request) => current?.ask('hall', { request }));
  function retry() {
    if (closed) return;
    if (state?.closed) {
      onStatus('ended');
      return;
    }
    clearTimeout(timer);
    onStatus(++retries > 3 ? 'offline' : 'reconnecting');
    timer = setTimeout(
      async () => {
        if (closed) return;
        retryController = new AbortController();
        const watchdog = setTimeout(() => retryController.abort(), 14500);
        try {
          await join(retryController.signal);
          if (!closed) onState(state);
        } catch (e) {
          if (e.message === ended) onStatus('ended');
          else retry();
        } finally {
          clearTimeout(watchdog);
        }
      },
      Math.min(12000, 700 * 2 ** Math.min(retries - 1, 5)),
    );
  }
  async function join(stop) {
    const channel = await dial(room, stop);
    const answer = await channel.ask('join', { room, token, profile });
    if (
      closed ||
      !answer.ok ||
      !answer.state?.players?.some((p) => p.id === answer.id) ||
      answer.state.hostId === answer.id ||
      (id && id !== answer.id) ||
      channel.closed
    ) {
      channel.close();
      throw Error(answer.error || blocked);
    }
    current = channel;
    state = answer.state;
    id = answer.id;
    retries = 0;
    party.receive(answer.hall);
    channel.ondrop = retry;
    channel.onframe = (frame) => {
      if (frame.hall) return party.receive(frame.hall);
      if (frame.state) state = frame.state;
      else if (Array.isArray(frame.changed)) {
        const updates = new Map(frame.changed.map((p) => [p.id, p]));
        state = {
          ...state,
          serverNow: frame.serverNow,
          players: state.players.map((p) =>
            updates.has(p.id) ? { ...p, ...updates.get(p.id) } : p,
          ),
        };
      } else return;
      onState(state);
    };
    onStatus('online');
  }
  await join(signal);
  const heartbeat = setInterval(() => {
    if (!current.closed) current.ask('ping');
  }, 6500);
  function close() {
    if (closed) return;
    closed = true;
    clearInterval(heartbeat);
    clearTimeout(timer);
    retryController?.abort();
    current.close();
    identity.close();
    window.removeEventListener('pagehide', hide);
  }
  function hide(e) {
    if (!e.persisted) close();
  }
  window.addEventListener('pagehide', hide);
  return {
    id,
    mode: 'peer',
    party,
    initialState: state,
    close,
    async send(type, payload = {}) {
      if (closed || current.closed) return lost;
      const result = await current.ask('act', { type, payload });
      if (type === 'profile' && result.ok) profile = { ...profile, ...payload };
      return result;
    },
  };
}
export async function connectPeerTown(options) {
  if (!options.createEvent) return guestRoom(options);
  const peer = await openPeer(await hostAddress(options.room), options.signal);
  return hostRoom(peer, options);
}
