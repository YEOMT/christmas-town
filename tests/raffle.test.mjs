import test from 'node:test';
import assert from 'node:assert/strict';
import {
  freshRaffle,
  parseParticipants,
  configureRaffle,
  uniformIndex,
  drawRaffle,
  remainingPrizes,
  eligibleParticipants,
  eligibleEntries,
  getRibbonTickets,
  ticketSerial,
  correctRaffle,
  validateRaffleSnapshot,
  restoreRaffle,
  raffleCSV,
} from '../dist/raffle-model.js';
import { freshState, newPlayer, applyAction, visibleState } from '../dist/room-core.js';
import { RIBBON_LOCATIONS } from '../dist/ribbon-locations.js';

const configure = (excludeWinners = true) =>
  configureRaffle(freshRaffle(), {
    people: '001 김하늘\n002 이기쁨\n003 박별빛\n001 김하늘',
    prizes: [
      { label: '성탄 선물', quantity: 2 },
      { label: '코코아', quantity: 2 },
    ],
    excludeWinners,
  });
const pick = (s, id, word = 0) =>
  drawRaffle(s, id, { word: () => word, now: 1734994800000 + s.nextDraw });

test('one normalized ticket per line, preserving leading zeroes, distinct same-name numbers and Korean normalization', () => {
  const p = parseParticipants(' 01  김하늘\r\n02 김하늘\n01 김하늘\n\n가\n가');
  assert.deepEqual(p.people, ['01 김하늘', '02 김하늘', '가']);
  assert.equal(p.duplicates, 2);
  assert.throws(() =>
    configureRaffle(freshRaffle(), { people: '', prizes: [{ label: 'A', quantity: 1 }] }),
  );
  assert.throws(() =>
    configureRaffle(freshRaffle(), { people: '1', prizes: [{ label: 'A', quantity: -2 }] }),
  );
  assert.throws(() =>
    configureRaffle(freshRaffle(), {
      people: '1',
      prizes: [
        { label: 'A', quantity: 1 },
        { label: 'A', quantity: 1 },
      ],
    }),
  );
});
test('uniform 32-bit rejection skips the biased tail and all eligible tickets have an index', () => {
  const sequence = [0xffffffff, 0xfffffffe];
  assert.equal(
    uniformIndex(3, () => sequence.shift()),
    2,
  );
  assert.equal(sequence.length, 0);
  for (let i = 0; i < 7; i++)
    assert.equal(
      uniformIndex(7, () => 7 * 31 + i),
      i,
    );
  assert.throws(() => uniformIndex(0, () => 1));
  assert.throws(() => uniformIndex(3, () => -2));
});
test('drawing decrements inventory exactly once, excludes every prior active winner across prize types and leaves inputs intact', () => {
  const start = configure(),
    one = pick(start, 'gift-1'),
    two = pick(one, 'gift-1'),
    three = pick(two, 'gift-2');
  assert.equal(start.draws.length, 0);
  assert.equal(start.prizes[0].quantity, 2);
  assert.equal(one.draws[0].participant, '001 김하늘');
  assert.equal(two.draws[1].participant, '002 이기쁨');
  assert.equal(three.draws[2].participant, '003 박별빛');
  assert.equal(remainingPrizes(three, 'gift-1'), 0);
  assert.equal(remainingPrizes(three, 'gift-2'), 1);
  assert.throws(() => pick(three, 'gift-2'), /참가자/);
  assert.throws(() => pick(two, 'gift-1'), /모두/);
});
test('optional repeat wins are available independent of teams, scores, ranks and previous prizes', () => {
  const s = configure(false),
    extra = { ...s, scores: [{ name: '001 김하늘', score: 1000000 }], party: { teams: ['blue'] } };
  const one = pick(s, 'gift-1', 1),
    again = pick(one, 'gift-2', 1);
  assert.equal(one.draws[0].participant, again.draws[1].participant);
  assert.equal(
    pick(extra, 'gift-1', 2).draws[0].participant,
    pick(s, 'gift-1', 2).draws[0].participant,
  );
});
test('corrections retain an audit trail and safely restore counts, eligibility and a prior award', () => {
  const one = pick(configure(), 'gift-1'),
    undo = correctRaffle(one, 'draw-1', true, 1734994900000);
  assert.equal(undo.draws.length, 1);
  assert.equal(remainingPrizes(undo, 'gift-1'), 2);
  assert.ok(eligibleParticipants(undo).includes('001 김하늘'));
  assert.equal(correctRaffle(undo, 'draw-1', true), undo);
  const restored = correctRaffle(undo, 'draw-1', false);
  assert.equal(restored.draws[0].voidedAt, null);
  assert.equal(remainingPrizes(restored, 'gift-1'), 1);
  const different = pick(undo, 'gift-2');
  assert.throws(() => correctRaffle(different, 'draw-1', false), /이미/);
});
test('editing names and quantities retains the historical prize name and blocks removal of awarded stock', () => {
  const one = pick(configure(), 'gift-1');
  const edited = configureRaffle(one, {
    people: one.people,
    prizes: [{ ...one.prizes[0], label: '기쁨 선물', quantity: 1 }, one.prizes[1]],
    excludeWinners: true,
  });
  assert.equal(edited.draws[0].prizeLabel, '성탄 선물');
  assert.equal(remainingPrizes(edited, 'gift-1'), 0);
  assert.throws(
    () => configureRaffle(edited, { people: one.people, prizes: [one.prizes[1]] }),
    /당첨 기록/,
  );
});
test('backup roundtrip restores stock and history, rejects over-allocation and duplicate identifiers', () => {
  const s = pick(configure(), 'gift-2', 2),
    json = JSON.parse(JSON.stringify(s));
  assert.deepEqual(validateRaffleSnapshot(json), s);
  assert.equal(restoreRaffle(s, json).revision, s.revision + 1);
  const wrong = structuredClone(json);
  wrong.draws.push({ ...wrong.draws[0], id: 'draw-2' }, { ...wrong.draws[0], id: 'draw-3' });
  wrong.nextDraw = 4;
  assert.throws(() => validateRaffleSnapshot(wrong));
  const duplicate = structuredClone(json);
  duplicate.prizes[1].id = duplicate.prizes[0].id;
  assert.throws(() => validateRaffleSnapshot(duplicate));
  const malformed = structuredClone(json);
  malformed.prizes[0].id = ['gift-1'];
  assert.throws(() => validateRaffleSnapshot(malformed));
});
test('spreadsheet export escapes quote, formula and delimiter while keeping cancelled winner history', () => {
  const s = configureRaffle(freshRaffle(), {
    people: '=SUM(1,2)',
    prizes: [{ label: '연필, "성탄"', quantity: 1 }],
  });
  const file = raffleCSV(correctRaffle(pick(s, 'gift-1'), 'draw-1', true, 1734995000000));
  assert.ok(file.startsWith('\uFEFF'));
  assert.ok(file.includes('"\'=SUM(1,2)"'));
  assert.ok(file.includes('"연필, ""성탄"""'));
  assert.ok(file.includes('"취소"'));
});

function earnedTickets() {
  const room = freshState();
  const sameName = '다온';
  const a = newPlayer('001122334455667788990000', { name: sameName });
  const b = newPlayer('001122334455667788991111', { name: sameName });
  room.players.push(a, b);
  let at = 100;
  for (const [player, spot] of [
    [a, RIBBON_LOCATIONS[0]],
    [a, RIBBON_LOCATIONS[3]],
    [b, RIBBON_LOCATIONS[0]],
  ]) {
    Object.assign(player, spot.at, { area: spot.area });
    applyAction(room, player.id, 'ribbonCollect', { ribbonId: spot.id }, at++);
    applyAction(room, player.id, 'ribbonCollect', { ribbonId: spot.id }, at++);
  }
  room.players.splice(0, 1);
  return { snapshot: visibleState(room), first: a.id, second: b.id };
}
const fromLedger = (tickets, excludeWinners = true) =>
  configureRaffle(freshRaffle(), {
    people: '수동 명단',
    tickets,
    excludeWinners,
    prizes: [{ label: '눈꽃 쿠키', quantity: 7 }],
  });
test('real room awards survive departure; wallet ownership and canonical location prevent duplicated or misattributed entries', () => {
  const { snapshot, first, second } = earnedTickets();
  const tickets = getRibbonTickets(snapshot);
  assert.equal(tickets.length, 3);
  assert.equal(getRibbonTickets(snapshot, first).length, 2);
  assert.equal(getRibbonTickets(snapshot, second).length, 1);
  assert.deepEqual(getRibbonTickets(snapshot, undefined), []);
  assert.equal(new Set(tickets.map((t) => ticketSerial(t.ticketId))).size, 3);
  snapshot.ribbons[second]['church-flower'] = snapshot.ribbons[first]['snow-lamp'];
  assert.equal(getRibbonTickets(snapshot).length, 3);
  assert.throws(() => fromLedger([...tickets, tickets[0]]));
  assert.throws(() => fromLedger([{ ...tickets[0], ownerId: second }]));
});
test('each ribbon has exactly one index, and one-win mode excludes all the owner’s tickets across names but keeps a namesake', () => {
  const { snapshot, first, second } = earnedTickets();
  const tickets = getRibbonTickets(snapshot);
  tickets[1].name = '새 이름';
  const s = fromLedger(tickets);
  assert.deepEqual(
    [0, 1, 2].map((index) => pick(s, 'gift-1', index).draws[0].ticketId),
    tickets.map((t) => t.ticketId),
  );
  const won = pick(s, 'gift-1');
  assert.equal(won.draws[0].ownerId, first);
  assert.deepEqual(
    eligibleEntries(won).map((t) => t.ownerId),
    [second],
  );
  const restored = correctRaffle(won, 'draw-1', true, 1734994999999);
  assert.equal(eligibleEntries(restored).length, 3);
  const alternative = pick(restored, 'gift-1', 1);
  assert.throws(() => correctRaffle(alternative, 'draw-1', false), /이미/);
  assert.equal(eligibleEntries(pick(won, 'gift-1')).length, 0);
});
test('repeat wins consume one ticket at a time, cannot duplicate a winning number, and survive refresh, backup and CSV export', () => {
  const { snapshot } = earnedTickets();
  const tickets = getRibbonTickets(snapshot);
  const won = pick(fromLedger(tickets, false), 'gift-1');
  const refreshed = configureRaffle(won, { ...won, tickets: getRibbonTickets(snapshot) });
  assert.equal(eligibleEntries(refreshed).length, 2);
  const again = pick(refreshed, 'gift-1');
  assert.equal(again.draws[0].ownerId, again.draws[1].ownerId);
  assert.notEqual(again.draws[0].ticketId, again.draws[1].ticketId);
  const data = JSON.parse(JSON.stringify(again));
  assert.deepEqual(validateRaffleSnapshot(data), again);
  assert.equal(eligibleEntries(restoreRaffle(freshRaffle(), data)).length, 1);
  const csv = raffleCSV(again);
  for (const d of again.draws) {
    assert.ok(csv.includes(d.ticketId));
    assert.ok(csv.includes(ticketSerial(d.ticketId)));
  }
  const reused = pick(correctRaffle(won, 'draw-1', true), 'gift-1');
  assert.throws(() => correctRaffle(reused, 'draw-1', false), /경품권/);
  data.draws[1].ticketId = data.draws[0].ticketId;
  assert.throws(() => validateRaffleSnapshot(data));
  const legacy = configure();
  delete legacy.tickets;
  assert.deepEqual(eligibleParticipants(validateRaffleSnapshot(legacy)), legacy.people);
  const manual = configureRaffle(again, {
    people: '한별',
    prizes: again.prizes,
    excludeWinners: true,
  });
  assert.deepEqual(eligibleParticipants(manual), ['한별']);
});
