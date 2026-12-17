import { hallAuthority } from './dist/party-relay.js';
import http from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, writeFile, rename, stat } from 'node:fs/promises';
import { resolve, dirname, sep, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { networkInterfaces } from 'node:os';
import { EVENT_ROOM, roomName } from './dist/room-entry.js';
import { PROTOCOL_VERSION } from './dist/firebase-config.js';
import { activeTotal } from './dist/score-rules.js';
import {
  applyAction,
  freshState,
  identifyHost,
  newPlayer,
  setAppearance,
  visibleState,
} from './dist/room-core.js';

const base = dirname(fileURLToPath(import.meta.url));
const root = resolve(base, 'dist');
const dataDir = resolve(process.env.TOWN_DATA_DIR || join(base, '.town-data'));
const port = Number(process.env.PORT || 3000);
const rooms = new Map();
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json',
  '.m4a': 'audio/mp4',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.txt': 'text/plain; charset=utf-8',
};
const reply = (res, status, data) => {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
};
const fail = (status, message) => Object.assign(Error(message), { status });
const identity = (room, token) =>
  createHash('sha256')
    .update(room + ':' + token)
    .digest('hex')
    .slice(0, 24);

async function loadRoom(name) {
  const state = freshState();
  const legacy = {};
  try {
    const saved = JSON.parse(await readFile(join(dataDir, name + '.json'), 'utf8'));
    if (Array.isArray(saved.scores))
      state.scores = saved.scores.map((entry) => ({
        ...entry,
        total: activeTotal(entry.games),
      }));
    if (Array.isArray(saved.ornaments)) state.ornaments = saved.ornaments;
    if (saved.officialResults) state.officialResults = saved.officialResults;
    if (Array.isArray(saved.finalResults?.scores)) state.finalResults = saved.finalResults;
    if (saved.archivedFinalResults) state.archivedFinalResults = saved.archivedFinalResults;
    if (saved.archivedFinalResults) state.archivedFinalResults = saved.archivedFinalResults;
    state.closed = saved.closed === true;
    state.chatPaused = saved.chatPaused === true;
    // Keep archived activity data on disk only, outside the live room state.
    for (const key of ['party', 'partyMembers', 'partyResults', 'quests', 'questLeaders']) {
      if (saved[key] != null) legacy[key] = saved[key];
    }
    for (const key of ['ribbons', 'candles']) {
      if (saved[key] && typeof saved[key] === 'object' && !Array.isArray(saved[key]))
        state[key] = saved[key];
    }
    if (EVENT_ROOM.test(name) && saved.event && typeof saved.event.creatorId === 'string')
      state.event = saved.event;
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  return {
    name,
    state,
    legacy,
    sessions: new Map(),
    recentAttempts: new Map(),
    dirty: false,
    changed: new Set(),
    save: Promise.resolve(),
    updatedAt: Date.now(),
  };
}
function getRoom(name) {
  if (!rooms.has(name)) {
    if (rooms.size >= 384) throw fail(503, '열린 광장이 많아요. 잠시 후 다시 시도해 주세요.');
    const pending = loadRoom(name).catch((error) => {
      rooms.delete(name);
      throw error;
    });
    rooms.set(name, pending);
  }
  return rooms.get(name);
}
function saveRoom(room) {
  const text = JSON.stringify({
    event: room.state.event,
    scores: room.state.scores,
    officialResults: room.state.officialResults,
    ornaments: room.state.ornaments,
    finalResults: room.state.finalResults,
    archivedFinalResults: room.state.archivedFinalResults,
    archivedFinalResults: room.state.archivedFinalResults,
    closed: room.state.closed,
    chatPaused: room.state.chatPaused,
    ...room.legacy,
    candles: room.state.candles,
    ribbons: room.state.ribbons,
  });
  const file = join(dataDir, room.name + '.json');
  room.save = room.save
    .catch(() => {})
    .then(async () => {
      await mkdir(dataDir, { recursive: true });
      await writeFile(file + '.tmp', text);
      await rename(file + '.tmp', file);
    });
  return room.save;
}
function stateFrame(payload) {
  return 'data: ' + JSON.stringify(payload) + '\n\n';
}
function venue(room) {
  if (!room.state.event) return null;
  room.hall ??= hallAuthority(room.state, (target) => {
    for (const [uid, session] of room.sessions) {
      if (!session.stream || (target && target !== uid && uid !== room.state.event.creatorId))
        continue;
      writeEvent(session.stream, stateFrame({ hall: room.hall.snapshot(uid) }));
    }
  });
  return room.hall;
}
function mark(room, id) {
  room.updatedAt = Date.now();
  if (id) room.changed.add(id);
  else room.dirty = true;
}
function writeEvent(res, frame) {
  if (res.destroyed) return;
  if (res.writableLength > 256000) res.destroy();
  else res.write(frame);
}
function publish(room) {
  if (!room.dirty && !room.changed.size) return;
  const state = visibleState(room.state);
  const data = room.dirty
    ? { state }
    : { changes: state.players.filter((p) => room.changed.has(p.id)), serverNow: state.serverNow };
  const frame = stateFrame(data);
  room.dirty = false;
  room.changed.clear();
  for (const session of room.sessions.values())
    if (session.stream) writeEvent(session.stream, frame);
}
function leave(room, id) {
  const session = room.sessions.get(id);
  if (!session) return;
  clearTimeout(session.timer);
  room.sessions.delete(id);
  session.stream?.end();
  const departing = room.state.players.find((p) => p.id === id);
  if (departing?.attempt) {
    room.recentAttempts.set(id, departing.attempt);
    for (const [key, attempt] of room.recentAttempts) {
      if (Date.now() - attempt.startedAt > 3600000 || room.recentAttempts.size > 256)
        room.recentAttempts.delete(key);
    }
  }
  room.state.players = room.state.players.filter((p) => p.id !== id);
  identifyHost(room.state);
  if (!room.state.players.length) room.state.round = null;
  mark(room);
}
function disconnectLater(room, id, session) {
  clearTimeout(session.timer);
  session.timer = setTimeout(() => {
    if (room.sessions.get(id) === session && !session.stream) leave(room, id);
  }, 12000);
}
async function bodyOf(req, maxBytes = 4096) {
  if (!(req.headers['content-type'] || '').startsWith('application/json'))
    throw fail(415, '올바른 요청 형식이 필요해요.');
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw fail(413, '메시지가 너무 길어요.');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    throw fail(400, '요청을 읽을 수 없어요.');
  }
}
function checkOrigin(req) {
  const origin = req.headers.origin;
  if (origin && new URL(origin).host !== req.headers.host && origin !== 'null')
    throw fail(403, '같은 행사 주소를 사용해 주세요.');
}
// Containers may allow HTTP while denying inspection of network interfaces.
// LAN address suggestions are optional and must not prevent a local server boot.
function availableInterfaces() {
  try {
    return networkInterfaces();
  } catch {
    return {};
  }
}
const lanHosts = () =>
  [
    ...new Set(
      Object.values(availableInterfaces())
        .flat()
        .filter(
          (i) =>
            i?.family === 'IPv4' &&
            !i.internal &&
            !i.address.startsWith('169.254.') &&
            !i.address.startsWith('127.'),
        )
        .map((i) => i.address),
    ),
  ].sort((a, b) => {
    const weight = (ip) => (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : 2);
    return weight(a) - weight(b);
  });
async function handleApi(req, res, name, operation) {
  checkOrigin(req);
  if (operation === 'meta' && req.method === 'GET') {
    if (!EVENT_ROOM.test(name)) throw fail(422, '초대 코드를 확인해 주세요.');
    const room = await getRoom(name);
    if (room.eventWrite) await room.eventWrite;
    if (!room.state.event) throw fail(404, '모임이 없어요. 진행자에게 코드를 확인해 주세요.');
    if (room.state.closed) throw fail(410, '이미 마감된 모임이에요.');
    return reply(res, 200, { name: room.state.event.name, protocol: PROTOCOL_VERSION });
  }
  if (operation === 'join' && req.method === 'POST') {
    const { profile, createEvent, protocol } = await bodyOf(req);
    if (protocol != null && protocol !== PROTOCOL_VERSION)
      throw fail(409, '마을 버전이 달라요. 새로고침해 주세요.');
    const auth = req.headers.authorization?.replace(/^Bearer /, '');
    const token =
      auth && /^[a-zA-Z\d_-]{43}$/.test(auth) ? auth : randomBytes(32).toString('base64url');
    const id = identity(name, token);
    const room = await getRoom(name);
    if (EVENT_ROOM.test(name)) {
      if (room.state.closed) throw fail(410, '이미 마감된 모임이에요.');
      if (!room.state.event) {
        const title = roomName(createEvent?.name);
        if (!title) throw fail(422, '등록된 행사방이 없어요. 호스트의 초대 코드를 확인하세요.');
        room.state.event = { name: title, creatorId: id, protocol: PROTOCOL_VERSION };
        room.eventWrite = saveRoom(room)
          .catch((error) => {
            delete room.state.event;
            throw error;
          })
          .finally(() => {
            room.eventWrite = null;
          });
      } else if (room.state.event.protocol != null && protocol !== room.state.event.protocol) {
        throw fail(409, '마을 버전이 달라요. 새로고침해 주세요.');
      } else if (createEvent && room.state.event.creatorId !== id) {
        throw fail(409, '이미 사용 중인 방 코드예요. 새 모임을 만들어 주세요.');
      }
      // A guest scanning immediately must wait for the same durable owner claim.
      if (room.eventWrite) await room.eventWrite;
    }
    let me = room.state.players.find((p) => p.id === id);
    if (!me) {
      if (room.state.players.length >= 120) throw fail(429, '이 광장의 정원은 120명이에요.');
      me = newPlayer(id, profile);
      const attempt = room.recentAttempts.get(id);
      if (attempt && Date.now() - attempt.startedAt <= 3600000) me.attempt = attempt;
      room.recentAttempts.delete(id);
      room.state.players.push(me);
      room.sessions.set(id, { stream: null, timer: null, hits: 0, window: Date.now() });
      identifyHost(room.state);
    } else setAppearance(me, profile);
    const record = room.state.scores.find((entry) => entry.id === id);
    if (record && (record.name !== me.name || record.color !== me.color)) {
      record.name = me.name;
      record.color = me.color;
      await saveRoom(room);
    }
    const session = room.sessions.get(id);
    if (!session.stream) disconnectLater(room, id, session);
    mark(room);
    return reply(res, 200, { id, token, transport: 'stream', state: visibleState(room.state) });
  }
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!token || !/^[a-zA-Z\d_-]{43}$/.test(token) || !rooms.has(name))
    throw fail(401, '다시 입장해 주세요.');
  const id = identity(name, token);
  const room = await rooms.get(name);
  const session = room.sessions.get(id);
  if (!session) throw fail(401, '다시 입장해 주세요.');
  if (operation === 'events' && req.method === 'GET') {
    if (session.stream) session.stream.end();
    clearTimeout(session.timer);
    session.stream = res;
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    });
    res.write(stateFrame({ state: visibleState(room.state), hall: venue(room)?.snapshot(id) }));
    res.on('close', () => {
      if (session.stream === res) {
        session.stream = null;
        if (room.sessions.has(id)) disconnectLater(room, id, session);
      }
    });
    return;
  }
  if (operation === 'leave' && req.method === 'POST') {
    leave(room, id);
    return reply(res, 200, { ok: true });
  }
  if (!['action', 'journey'].includes(operation) || req.method !== 'POST')
    throw fail(404, '주소를 확인해 주세요.');
  const request = await bodyOf(
    req,
    operation === 'journey' && room.state.event?.creatorId === id ? 262144 : 4096,
  );
  const { type, payload } = request;
  const now = Date.now();
  if (now - session.window >= 1000) {
    session.window = now;
    session.hits = 0;
  }
  if (++session.hits > 32) throw fail(429, '잠시 후 다시 시도해 주세요.');
  if (operation === 'journey') {
    const hall = venue(room);
    if (!hall) throw fail(400, '모임을 먼저 열어 주세요.');
    return reply(res, 200, hall.act(id, request));
  }
  try {
    applyAction(room.state, id, type, payload);
  } catch (error) {
    throw fail(400, error.message);
  }
  mark(
    room,
    ['move', 'emote', 'gameMove', 'enterArea', 'seat', 'stand', 'instrument'].includes(type)
      ? id
      : undefined,
  );
  if (
    type === 'finish' ||
    type === 'finishAttempt' ||
    type === 'publishResults' ||
    type === 'start' ||
    type === 'ornament' ||
    ['ribbonCollect', 'pauseChat', 'closeEvent'].includes(type) ||
    (type === 'profile' && room.state.scores.some((s) => s.id === id))
  )
    await saveRoom(room);
  reply(res, 200, { ok: true });
}
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const pathname = decodeURIComponent(url.pathname);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    if (pathname === '/health' || pathname === '/api/health')
      return reply(res, 200, { ok: true, service: 'christmas-town' });
    if (pathname === '/api/lan' && req.method === 'GET') {
      const peer = req.socket.remoteAddress;
      const host = new URL('http://' + req.headers.host).hostname;
      if (
        !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(peer) ||
        !['localhost', '127.0.0.1', '[::1]'].includes(host)
      )
        throw fail(403, '행사 컴퓨터에서 열어 주세요.');
      return reply(res, 200, {
        origins: lanHosts().map((host) => 'http://' + host + ':' + server.address().port),
      });
    }
    const api = /^\/api\/town\/([^/]{1,64})\/(join|events|action|journey|leave|meta)$/.exec(
      pathname,
    );
    if (api && /^[\p{L}\p{N}_-]{1,48}$/u.test(api[1]))
      return await handleApi(req, res, api[1], api[2]);
    if (req.method !== 'GET' && req.method !== 'HEAD') throw fail(405, '지원하지 않는 요청이에요.');
    if (
      pathname.startsWith('/api/') ||
      /(?:^|\/)(?:\.|server(?:\/|$)|client(?:\/|$))/.test(pathname) ||
      pathname.includes('\\')
    )
      throw fail(404, '파일을 찾을 수 없어요.');
    const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + sep)) throw fail(404, '파일을 찾을 수 없어요.');
    const info = await stat(file);
    if (!info.isFile()) throw fail(404, '파일을 찾을 수 없어요.');
    res.writeHead(200, {
      'Content-Type': mime[extname(file)] || 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': 'no-cache',
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res);
  } catch (error) {
    const status = error.status || (error.code === 'ENOENT' ? 404 : 500);
    if (!res.headersSent)
      reply(res, status, {
        ok: false,
        error: status === 500 ? '서버 연결을 확인해 주세요.' : error.message,
      });
    else res.end();
    if (status === 500) console.error('[town]', error.message);
  }
});
const timer = setInterval(() => {
  for (const roomPromise of rooms.values()) roomPromise.then(publish).catch(() => {});
}, 85);
const heartbeat = setInterval(() => {
  for (const [name, pending] of rooms)
    pending
      .then((room) => {
        for (const session of room.sessions.values())
          if (session.stream) writeEvent(session.stream, ': heartbeat\n\n');
        for (const [id, attempt] of room.recentAttempts)
          if (Date.now() - attempt.startedAt > 3600000) room.recentAttempts.delete(id);
        if (
          !room.sessions.size &&
          !room.recentAttempts.size &&
          Date.now() - room.updatedAt > 120000
        )
          rooms.delete(name);
      })
      .catch(() => {});
}, 10000);
server.listen(port, '0.0.0.0', () => {
  console.log('크리스마스 타운  http://localhost:' + server.address().port);
  for (const host of lanHosts())
    console.log('같은 Wi-Fi에서  http://' + host + ':' + server.address().port);
});
async function shutdown() {
  clearInterval(timer);
  clearInterval(heartbeat);
  server.close();
  for (const pending of rooms.values()) {
    const room = await pending;
    for (const session of room.sessions.values()) {
      clearTimeout(session.timer);
      session.stream?.end();
    }
    await room.save.catch(() => {});
  }
  process.exit(0);
}
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
