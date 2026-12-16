import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sampleCSV, parseBank, sampleBank, csv } from '../dist/party-content.js';
import {
  GAMES4,
  createParty,
  advance,
  normalizeGame,
  standings4,
  routeNodes,
  pendingAction,
} from '../dist/party-core.js';
import { READINGS } from '../dist/journey-readings.js';
import { invitationURL } from '../dist/room-entry.js';
import { townBackend } from '../dist/town-net.js';
test('CSV and JSON round-trip in Korean including BOM, multiline quotes and final OX value', () => {
  for (const count of [2, 3]) {
    const bank = sampleBank(count);
    assert.deepEqual(parseBank(sampleCSV(count)), bank);
    const quoted = '예수님께서 "너희는,\n나를 누구라 하느냐"';
    const encoded = sampleCSV(count).replace(bank[0].prompt, quoted.replaceAll('"', '""'));
    bank[0].prompt = quoted;
    assert.deepEqual(parseBank(encoded), bank);
    assert.deepEqual(parseBank(JSON.stringify(bank)), bank);
    for (const v of [null, undefined, -1, 4, 0.5]) {
      bank[0].answer = v;
      assert.throws(() => parseBank(JSON.stringify(bank)));
    }
  }
  assert.throws(() => parseBank(sampleCSV().replace('"X"\r\n', '""\r\n')));
  assert.throws(() => parseBank(sampleCSV() + '"'));
  assert.match(csv([['=1+1']]), /'=1/);
});
test('game normalization is fixed and preserves raw high-score precision, 25ms reaction bins', () => {
  assert.deepEqual(
    GAMES4.map((x) => x.target),
    [12000, 5000, 2000, 1000, 10000, 12],
  );
  for (const g of GAMES4) {
    if (g.id !== 'reaction') {
      assert.equal(normalizeGame(g, g.target), 100);
      assert.equal(normalizeGame(g, g.target / 2), 50);
    }
    assert.throws(() => normalizeGame(g, g.max + 1));
  }
  const r = GAMES4[3];
  assert.equal(normalizeGame(r, 150), 100);
  assert.equal(normalizeGame(r, 575), 50);
  assert.equal(normalizeGame(r, 570), normalizeGame(r, 584));
  assert.equal(normalizeGame(r, 1000), 0);
  assert.equal(normalizeGame(r, 0, 'early'), 0);
});
test('Firebase-specific invitation never falls through into a peer room on a non-configured build', () => {
  const url = invitationURL('https://yeomt.github.io/christmas-town/?via=firebase', 'CT-ABCD-2345');
  assert.equal(new URL(url).searchParams.get('via'), 'firebase');
  assert.ok(['preview', 'firebase'].includes(townBackend(url)));
});
test('nine readings stay separate from questions, two pages lead into Bethlehem', () => {
  assert.equal(new Set(READINGS.map((v) => v.reference)).size, 9);
  assert.equal(
    READINGS.reduce((n, v) => n + v.verses.length, 0),
    13,
  );
  assert.ok(
    READINGS.every(
      (v) =>
        v.translation === '개역개정' && v.verses.every(Boolean) && v.source.startsWith('https://'),
    ),
  );
});
test('full 6-round game with frozen denominators, timed proxy, immutable dice, ties, missing score and late admission', () => {
  const players = ['one', 'two', 'three', 'four', 'five'].map((id) => ({ name: id, id }));
  const teams = { one: 't0', two: 't0', three: 't1', four: 't2', five: 't3' };
  const bank = sampleBank(3),
    ctx = { bank, players, hostId: 'host', now: 10000, inputs: {} };
  let s = createParty(players, teams, bank);
  const act = (type = 'next', args = {}) => {
    s = advance(s, { type, ...args }, ctx);
    ctx.now += 50;
  };
  assert.equal(s.phase, 'prologue');
  const pages = [s.verseId];
  act();
  for (let i = 1; i <= 6; i++) {
    assert.equal(s.round, i);
    pages.push(s.verseId);
    if (s.verseId === 5) {
      act();
      pages.push(s.verseId);
    }
    act();
    if (i === 1) {
      const end = s.endsAt;
      act('pause');
      ctx.now += 950;
      assert.throws(() => act());
      act('resume');
      assert.equal(s.endsAt, end + 1000);
      players.push({ name: 'late', id: 'late' });
      assert.ok(!s.roster.late);
    }
    if (i === 2) assert.ok(s.roster.late);
    for (let j = 0; j < 3; j++) {
      assert.equal(s.phase, 'quiz');
      assert.ok(!Object.hasOwn(s.question, 'answer'));
      ctx.inputs = {
        answers: Object.fromEntries(
          Object.keys(s.roster).map((u) => [u, { answer: bank[(i - 1) * 3 + j].answer }]),
        ),
      };
      act();
      act();
    }
    assert.equal(s.phase, 'board');
    ctx.inputs = {};
    assert.throws(() => act('process', { team: 't0' }));
    for (let turn = 1; turn <= 2; turn++) {
      assert.equal(s.boardTurnIndex, turn);
      for (const team of Object.keys(s.paths)) {
        while (pendingAction(s.paths[team])) {
          ctx.now += 10001;
          const saved = s.paths[team].die;
          act('process', { team });
          if (saved) assert.equal(s.paths[team].die, saved);
        }
        const p = s.paths[team];
        assert.equal(p.node, (p.from + p.steps) % 20);
        assert.ok(routeNodes(p.die, p.from).includes((p.from + p.die) % 20));
        assert.ok(Number.isInteger(p.reward) && p.reward >= -10 && p.reward <= 35);
        assert.throws(() => act('process', { team }));
      }
      act();
    }
    ctx.inputs = {
      ready: Object.fromEntries(Object.keys(s.roster).map((id) => [id, { ok: true }])),
    };
    act();
    const g = GAMES4[i - 1];
    assert.equal(s.endsAt - s.startsAt, g.seconds * 1000);
    ctx.inputs = { results: {} };
    for (const id of Object.keys(s.roster))
      if (i !== 1 || id !== 'two') {
        ctx.inputs.results[id] = {
          attemptId: s.attempts[id],
          gameId: s.gameId,
          rulesVersion: g.version,
          rawScore: g.id === 'reaction' ? 150 : g.target,
          status: 'ok',
        };
      }
    if (i === 1) {
      assert.throws(() => act());
      ctx.now = s.endsAt + 15001;
    }
    act();
    assert.equal(s.phase, 'result');
    if (i === 1) {
      const team = standings4(s).teams.find((t) => t.id === 't0');
      assert.equal(team.points, 60 + s.ledger[0].paths.t0.reward);
      assert.equal(s.ledger[0].individual.two.result.status, 'missing');
    }
    act();
  }
  pages.push(s.verseId);
  assert.deepEqual(pages, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  act();
  assert.equal(s.phase, 'awards');
  assert.ok(
    s.finalResults.teams.every(
      (t) => t.points === s.teams.find((v) => v.id === t.id).score && t.points >= 0,
    ),
  );
  assert.equal(s.finalResults.people.filter((p) => p.rank === 1).length, 4);
  assert.deepEqual(standings4(JSON.parse(JSON.stringify(s))), s.finalResults);
  act();
  assert.equal(s.phase, 'closed');
  assert.throws(() => act());
});
