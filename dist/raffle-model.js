import { RIBBON_LOCATIONS } from './ribbon-locations.js';

// Manual entries use the typed name or number. Earned tickets belong to a stable player ID.
const MAX_PARTICIPANTS = 5000;
const MAX_TICKETS = MAX_PARTICIPANTS * RIBBON_LOCATIONS.length;
const MAX_PRIZES = 250;
const MAX_DRAW_LOG = 30000;
const DRAW_ID = /^draw-[1-9]\d{0,8}$/;
const PRIZE_ID = /^gift-[1-9]\d{0,8}$/;

export function freshRaffle() {
  return {
    version: 1,
    revision: 0,
    people: [],
    tickets: [],
    prizes: [],
    draws: [],
    excludeWinners: true,
    nextPrize: 1,
    nextDraw: 1,
  };
}

function label(value, limit) {
  if (typeof value !== 'string') throw new Error('이름이나 번호를 글자로 입력해 주세요.');
  const normalized = value
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
  if ([...normalized].length > limit)
    throw new Error('한 이름은 ' + limit + '자까지 입력할 수 있어요.');
  return normalized;
}

export function parseParticipants(value) {
  const rows = Array.isArray(value) ? value : String(value ?? '').split(/\r?\n|\r/u);
  const unique = new Set();
  let duplicates = 0;
  for (const row of rows) {
    const name = label(row, 64);
    if (!name) continue;
    if (unique.has(name)) duplicates++;
    else unique.add(name);
  }
  if (unique.size > MAX_PARTICIPANTS)
    throw new Error('참가자는 한 추첨소에 5,000명까지 등록할 수 있어요.');
  return { people: [...unique], duplicates };
}
const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const timeOK = (t) => Number.isSafeInteger(t) && t >= 0 && t <= 8640000000000000;
const locations = new Set(RIBBON_LOCATIONS.map((p) => p.id));

function validTicketRef(ownerId, ticketId) {
  if (typeof ownerId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(ownerId)) return false;
  if (typeof ticketId !== 'string' || !ticketId.startsWith(ownerId + ':')) return false;
  return locations.has(ticketId.slice(ownerId.length + 1));
}
export function getRibbonTickets(snapshot, ownerId) {
  const ledger = snapshot?.ribbons || {};
  // A wallet awaiting its player ID must never display the whole room's entries.
  const owners = arguments.length === 1 ? Object.keys(ledger) : [ownerId];
  const tickets = [];
  for (const id of owners) {
    if (typeof id !== 'string' || !Object.hasOwn(ledger, id)) continue;
    for (const { id: location } of RIBBON_LOCATIONS) {
      const t = ledger[id]?.[location];
      if (
        !t ||
        t.ownerId !== id ||
        t.location !== location ||
        t.ticketId !== id + ':' + location ||
        t.number !== t.ticketId ||
        !validTicketRef(id, t.ticketId) ||
        typeof t.name !== 'string' ||
        !t.name.trim() ||
        [...t.name].length > 64 ||
        !timeOK(t.earnedAt)
      )
        continue;
      const name = label(t.name, 64);
      if (name)
        tickets.push({
          ticketId: t.ticketId,
          number: t.number,
          name,
          ownerId: id,
          location,
          earnedAt: t.earnedAt,
        });
    }
  }
  return tickets.sort((a, b) => a.earnedAt - b.earnedAt || a.ticketId.localeCompare(b.ticketId));
}
// A short, reproducible drawing code for display. Only the full ticket ID is used for identity.
export function ticketSerial(ticketId) {
  let hash = 14695981039346656037n;
  for (const c of ticketId)
    hash = BigInt.asUintN(64, (hash ^ BigInt(c.codePointAt(0))) * 1099511628211n);
  const serial = hash.toString(32).toUpperCase().padStart(13, '0').slice(-10);
  return serial.slice(0, 5) + '-' + serial.slice(5);
}
function normalizeTickets(rows) {
  if (!Array.isArray(rows) || rows.length > MAX_TICKETS)
    throw new Error('경품권 목록을 확인해 주세요.');
  const seen = new Set();
  return rows.map((t) => {
    if (!validTicketRef(t?.ownerId, t?.ticketId) || seen.has(t.ticketId))
      throw new Error('경품권 번호나 소유자를 확인해 주세요.');
    const name = label(t.name, 64);
    if (!name) throw new Error('경품권 소유자의 이름을 확인해 주세요.');
    seen.add(t.ticketId);
    return { ticketId: t.ticketId, ownerId: t.ownerId, name };
  });
}
const nextState = (s, changes) => ({ ...s, ...changes, revision: s.revision + 1 });
export const awardedCount = (s, id) =>
  s.draws.filter((d) => d.prizeId === id && d.voidedAt == null).length;
export const remainingPrizes = (s, id) =>
  Math.max(0, (s.prizes.find((p) => p.id === id)?.quantity ?? 0) - awardedCount(s, id));
export function eligibleEntries(s) {
  const active = s.draws.filter((d) => d.voidedAt == null);
  if (s.tickets?.length) {
    const used = new Set(active.map((d) => d.ticketId));
    const won = new Set(active.map((d) => d.ownerId));
    return s.tickets
      .filter((t) => !used.has(t.ticketId) && (!s.excludeWinners || !won.has(t.ownerId)))
      .map((t) => ({ participant: t.name, ticketId: t.ticketId, ownerId: t.ownerId }));
  }
  const won = new Set(active.filter((d) => !d.ticketId).map((d) => d.participant));
  return s.people
    .filter((name) => !s.excludeWinners || !won.has(name))
    .map((participant) => ({ participant }));
}
export function eligibleParticipants(s) {
  return eligibleEntries(s).map((entry) => entry.participant);
}
export function configureRaffle(s, { people, prizes, excludeWinners, tickets = [] }) {
  const nextTickets = normalizeTickets(tickets);
  const nextPeople = parseParticipants(people).people;
  if (!nextPeople.length && !nextTickets.length)
    throw new Error('참가자 이름이나 번호를 한 명 이상 입력해 주세요.');
  if (!Array.isArray(prizes) || !prizes.length || prizes.length > MAX_PRIZES)
    throw new Error('경품을 1~250종 등록해 주세요.');
  const seenNames = new Set(),
    seenIds = new Set();
  let nextPrize = s.nextPrize;
  const nextPrizes = prizes.map((row) => {
    const title = label(row?.label, 70),
      quantity = Number(row?.quantity);
    if (!title) throw new Error('경품 이름을 입력해 주세요.');
    if (!integer(quantity, 1, 9999))
      throw new Error('경품 수량은 1~9,999 사이의 정수로 입력해 주세요.');
    if (seenNames.has(title))
      throw new Error('이름이 같은 경품은 한 줄에 합쳐 수량을 입력해 주세요.');
    let id = row.id || null;
    if (id && (!s.prizes.some((p) => p.id === id) || seenIds.has(id)))
      throw new Error('경품 목록이 바뀌었어요. 최신 설정을 다시 열어 주세요.');
    if (!id) id = 'gift-' + nextPrize++;
    if (quantity < awardedCount(s, id))
      throw new Error('이미 당첨된 수량보다 경품 수량을 줄일 수 없어요.');
    seenNames.add(title);
    seenIds.add(id);
    return { id, label: title, quantity };
  });
  if (s.prizes.some((p) => !seenIds.has(p.id) && awardedCount(s, p.id) > 0))
    throw new Error('당첨 기록이 있는 경품은 수량을 조정하거나 기록을 먼저 취소해 주세요.');
  return nextState(s, {
    people: nextPeople,
    tickets: nextTickets,
    prizes: nextPrizes,
    excludeWinners: excludeWinners !== false,
    nextPrize,
  });
}

function randomWord() {
  if (!globalThis.crypto?.getRandomValues)
    throw new Error(
      '이 브라우저에서 안전한 난수를 생성할 수 없어요. 최신 브라우저에서 추첨소를 열어 주세요.',
    );
  return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
}
// Rejection sampling gives every index the same number of 32-bit outcomes.
export function uniformIndex(count, word = randomWord) {
  if (!integer(count, 1, 4294967296)) throw new Error('추첨할 참가자가 없어요.');
  const limit = Math.floor(4294967296 / count) * count;
  let value;
  do {
    value = word();
    if (!integer(value, 0, 4294967295)) throw new Error('난수를 읽을 수 없어요.');
  } while (value >= limit);
  return value % count;
}
export function drawRaffle(s, prizeId, { now = Date.now(), word = randomWord } = {}) {
  const prize = s.prizes.find((p) => p.id === prizeId);
  if (!prize || remainingPrizes(s, prizeId) < 1) throw new Error('이 경품은 모두 추첨했어요.');
  const pool = eligibleEntries(s);
  if (!pool.length)
    throw new Error('추첨할 참가자가 없어요. 참가자나 중복 당첨 설정을 확인해 주세요.');
  if (s.draws.length >= MAX_DRAW_LOG)
    throw new Error('당첨 기록을 백업하고 새 행사 공간에서 진행해 주세요.');
  if (!timeOK(now)) throw new Error('추첨 시간을 읽을 수 없어요.');
  const result = {
    id: 'draw-' + s.nextDraw,
    prizeId,
    prizeLabel: prize.label,
    ...pool[uniformIndex(pool.length, word)],
    at: now,
    voidedAt: null,
  };
  return nextState(s, { draws: [...s.draws, result], nextDraw: s.nextDraw + 1 });
}
export function correctRaffle(s, drawId, undo, now = Date.now()) {
  const target = s.draws.find((d) => d.id === drawId);
  if (!target || !timeOK(now)) throw new Error('당첨 기록을 확인해 주세요.');
  if ((target.voidedAt != null) === undo) return s;
  if (!undo) {
    if (!remainingPrizes(s, target.prizeId)) throw new Error('복구할 경품의 남은 수량이 없어요.');
    const active = s.draws.filter((d) => d.voidedAt == null);
    if (target.ticketId && active.some((d) => d.ticketId === target.ticketId))
      throw new Error('이 경품권으로 이미 다른 경품에 당첨되었어요.');
    if (
      s.excludeWinners &&
      active.some((d) =>
        target.ticketId
          ? d.ownerId === target.ownerId
          : !d.ticketId && d.participant === target.participant,
      )
    )
      throw new Error('이 참가자는 이미 다른 경품에 당첨되었어요.');
  }
  const draws = s.draws.map((d) => (d.id === drawId ? { ...d, voidedAt: undo ? now : null } : d));
  return nextState(s, { draws });
}
export function validateRaffleSnapshot(raw) {
  const invalid = () => {
    throw new Error('올바른 크리스마스 타운 추첨소 백업을 선택해 주세요.');
  };
  if (
    !raw ||
    raw.version !== 1 ||
    !integer(raw.revision, 0, 1e9) ||
    typeof raw.excludeWinners !== 'boolean' ||
    !Array.isArray(raw.people) ||
    raw.people.length > MAX_PARTICIPANTS ||
    !Array.isArray(raw.prizes) ||
    raw.prizes.length > MAX_PRIZES ||
    !Array.isArray(raw.draws) ||
    raw.draws.length > MAX_DRAW_LOG ||
    !integer(raw.nextPrize, 1, 1e9) ||
    !integer(raw.nextDraw, 1, 1e9)
  )
    invalid();
  const people = parseParticipants(raw.people).people;
  const tickets = normalizeTickets(raw.tickets === undefined ? [] : raw.tickets);
  if (people.length !== raw.people.length || people.some((p, i) => p !== raw.people[i])) invalid();
  const prizes = [],
    draws = [],
    prizeIds = new Set(),
    prizeLabels = new Set(),
    drawIds = new Set(),
    awardedTickets = new Set(),
    counts = new Map();
  for (const p of raw.prizes) {
    if (
      !p ||
      typeof p.id !== 'string' ||
      !PRIZE_ID.test(p.id) ||
      prizeIds.has(p.id) ||
      !p.label ||
      p.label !== label(p.label, 70) ||
      prizeLabels.has(p.label) ||
      !integer(p.quantity, 1, 9999) ||
      Number(p.id.slice(5)) >= raw.nextPrize
    )
      invalid();
    prizeIds.add(p.id);
    prizeLabels.add(p.label);
    prizes.push({ id: p.id, label: p.label, quantity: p.quantity });
  }
  for (const d of raw.draws) {
    if (
      !d ||
      typeof d.id !== 'string' ||
      !DRAW_ID.test(d.id) ||
      drawIds.has(d.id) ||
      Number(d.id.slice(5)) >= raw.nextDraw ||
      typeof d.prizeId !== 'string' ||
      !PRIZE_ID.test(d.prizeId) ||
      Number(d.prizeId.slice(5)) >= raw.nextPrize ||
      !d.participant ||
      label(d.participant, 64) !== d.participant ||
      !d.prizeLabel ||
      label(d.prizeLabel, 70) !== d.prizeLabel ||
      !timeOK(d.at) ||
      (d.voidedAt !== null && !timeOK(d.voidedAt))
    )
      invalid();
    const ribbon = Object.hasOwn(d, 'ticketId') || Object.hasOwn(d, 'ownerId');
    if (ribbon && !validTicketRef(d.ownerId, d.ticketId)) invalid();
    if (d.voidedAt === null) {
      if (ribbon && awardedTickets.has(d.ticketId)) invalid();
      if (ribbon) awardedTickets.add(d.ticketId);
      if (!prizeIds.has(d.prizeId)) invalid();
      counts.set(d.prizeId, (counts.get(d.prizeId) || 0) + 1);
    }
    drawIds.add(d.id);
    draws.push({
      id: d.id,
      prizeId: d.prizeId,
      prizeLabel: d.prizeLabel,
      participant: d.participant,
      ...(ribbon ? { ticketId: d.ticketId, ownerId: d.ownerId } : {}),
      at: d.at,
      voidedAt: d.voidedAt,
    });
  }
  if (prizes.some((p) => (counts.get(p.id) || 0) > p.quantity)) invalid();
  return {
    version: 1,
    revision: raw.revision,
    people,
    tickets,
    prizes,
    draws,
    excludeWinners: raw.excludeWinners,
    nextPrize: raw.nextPrize,
    nextDraw: raw.nextDraw,
  };
}
export function restoreRaffle(s, raw) {
  return { ...validateRaffleSnapshot(raw), revision: s.revision + 1 };
}
export function raffleCSV(s) {
  const cell = (value) => {
    let text = String(value);
    if (/^[-=+@\t\r\n]/u.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  const includeTickets = s.draws.some((d) => d.ticketId);
  const rows = [
    [
      '추첨 번호',
      '경품',
      '당첨자',
      '추첨 시각',
      '상태',
      '취소 시각',
      ...(includeTickets ? ['경품권 번호', '경품권 원본 ID'] : []),
    ],
    ...s.draws.map((d) => [
      d.id.slice(5),
      d.prizeLabel,
      d.participant,
      new Date(d.at).toISOString(),
      d.voidedAt === null ? '당첨' : '취소',
      d.voidedAt === null ? '' : new Date(d.voidedAt).toISOString(),
      ...(includeTickets ? [d.ticketId ? ticketSerial(d.ticketId) : '', d.ticketId || ''] : []),
    ]),
  ];
  return '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
}
