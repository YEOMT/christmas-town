import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseBank, csv } from '../dist/party-content.js';
import { hostBank, sampleBank, sampleCSV } from '../dist/covenant-host.js';
import { readFileSync, existsSync } from 'node:fs';
import {
  GAMES4,
  createParty,
  advance,
  normalizeGame,
  standings4,
  routeNodes,
  pendingAction,
} from '../dist/party-core.js';
import { CHAPTERS, CLOSING, currentScene } from '../dist/journey-readings.js';
import { invitationURL } from '../dist/room-entry.js';
import { townBackend } from '../dist/town-net.js';
test('CSV and JSON round-trip in Korean including BOM, multiline quotes and four choices', () => {
  for (const count of [4]) {
    const bank = sampleBank(count);
    assert.deepEqual(parseBank(sampleCSV(count)), bank);
    const quoted = '예수님께서 "너희는,\n나를 누구라 하느냐"';
    const encoded = sampleCSV(count).replace(
      bank[0].prompt,
      '"' + quoted.replaceAll('"', '""') + '"',
    );
    bank[0].prompt = quoted;
    assert.deepEqual(parseBank(encoded), bank);
    assert.deepEqual(parseBank(JSON.stringify(bank)), bank);
    for (const v of [null, undefined, -1, 4, 0.5]) {
      bank[0].answer = v;
      assert.throws(() => parseBank(JSON.stringify(bank)));
    }
  }
  assert.throws(() => parseBank(sampleCSV().replace(',A\n', ',X\n')));
  assert.throws(() => parseBank(sampleCSV() + '"'));
  assert.match(csv([['=1+1']]), /'=1/);
});
test('game normalization is fixed and preserves raw high-score precision, 25ms reaction bins', () => {
  assert.deepEqual(
    GAMES4.map((x) => x.target),
    [1000, 2000, 12, 12000, 10000, 5000],
  );
  for (const g of GAMES4) {
    if (g.id !== 'reaction') {
      assert.equal(normalizeGame(g, g.target), 100);
      assert.equal(normalizeGame(g, g.target / 2), 50);
    }
    assert.throws(() => normalizeGame(g, g.max + 1));
  }
  const r = GAMES4[0];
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
test('the 20 authored cards and templates match and use local art', () => {
  for (const ext of ['csv', 'json'])
    assert.deepEqual(
      parseBank(readFileSync('Covenant_Journey_Quiz_20_Questions.' + ext, 'utf8')),
      sampleBank(),
    );
  const bank = sampleBank();
  assert.deepEqual(
    bank.map((q) => q.answer + 1),
    [1, 2, 3, 2, 1, 3, 2, 3, 2, 1, 3, 2, 2, 3, 4, 2, 1, 3, 2, 3],
  );
  assert.equal(bank[14].choices[3], '임마누엘');
  assert.deepEqual(hostBank(parseBank(sampleCSV())), hostBank());
  for (const ext of ['csv', 'json'])
    assert.deepEqual(parseBank(readFileSync('docs/quiz-sample.' + ext, 'utf8')), bank);
  assert.deepEqual(
    CHAPTERS.map((c) => c.scenes[0].reference),
    ['창세기 1:1', '창세기 3:15', '사무엘하 7:13', '미가 5:2', '누가복음 2:11'],
  );
  assert.equal(CLOSING.verse.reference, '요한복음 3:16');
  assert.deepEqual(
    hostBank()
      .slice(12, 16)
      .map((q) => q.explanation.reference),
    ['미가 5:2', '스가랴 9:9', '이사야 7:14', '이사야 53:5'],
  );
  for (const { art } of [
    ...CHAPTERS.flatMap((c) => [...c.scenes, ...Object.values(c.after || {})]),
    ...Object.values(CLOSING).filter((v) => v.art),
    ...hostBank()
      .map((q) => q.explanation)
      .filter(Boolean),
  ])
    assert.ok(existsSync('dist/art/cj-' + art + '.webp'));
  assert.equal(hostBank().filter((q) => q.explanation?.verse).length, 4);
});
test('five chapters and bonus with frozen denominators, timed proxy, immutable dice, ties, missing score and late admission', () => {
  const players = ['one', 'two', 'three', 'four', 'five'].map((id) => ({ name: id, id }));
  const teams = { one: 't0', two: 't0', three: 't1', four: 't2', five: 't3' };
  const bank = hostBank(),
    ctx = { bank, players, hostId: 'host', now: 10000, inputs: {} };
  let s = createParty(players, teams, bank);
  const act = (type = 'next', args = {}) => {
    s = advance(s, { type, ...args }, ctx);
    ctx.now += 50;
  };
  assert.equal(s.phase, 'prologue');
  const pages = [];
  for (let i = 1; i <= 6; i++) {
    assert.equal(s.round, Math.min(i, 5));
    if (i <= 5) {
      while (['verse', 'prologue'].includes(s.phase)) {
        pages.push(currentScene(s).art);
        act();
      }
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
      for (let j = 0; j < 4; j++) {
        assert.equal(s.phase, 'quiz');
        assert.deepEqual(Object.keys(s.question), ['prompt', 'choices']);
        if (i === 4 && j === 1) assert.ok(!JSON.stringify(s).includes('시온의 딸아'));
        ctx.inputs = {
          answers: Object.fromEntries(
            Object.keys(s.roster).map((u) => [u, { answer: bank[(i - 1) * 4 + j].answer }]),
          ),
        };
        act();
        assert.deepEqual(s.quiz.at(-1).explanation, bank[(i - 1) * 4 + j].explanation);
        act();
        if (i === 2 || (i === 5 && j > 0)) {
          const before = structuredClone(s.scoreEvents);
          assert.equal(s.phase, 'verse');
          assert.equal(s.sceneIndex, j + 1);
          assert.equal(s.endsAt, 0);
          assert.equal(
            currentScene(s).art,
            (i === 2
              ? ['noah', 'abraham', 'exodus', 'sinai']
              : ['', 'disciples', 'cross', 'resurrection'])[j],
          );
          assert.throws(() => act('back'));
          act();
          assert.deepEqual(s.scoreEvents, before);
        }
      }
      assert.equal(s.phase, 'board');
      ctx.inputs = {};
      assert.throws(() => act('process', { team: 't0' }));
      {
        assert.equal(s.boardTurnIndex, 1);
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
      assert.equal(s.review, true);
      assert.throws(() => act());
      act('approve');
      const team = standings4(s).teams.find((t) => t.id === 't0');
      assert.equal(team.points, 60 + s.ledger[0].paths.t0.reward);
      assert.equal(s.ledger[0].individual.two.result.status, 'missing');
    }
    act();
  }
  assert.deepEqual(
    pages,
    CHAPTERS.flatMap((c) => c.scenes.map((v) => v.art)),
  );
  assert.equal(s.scoreEvents.filter((e) => e.kind === 'bonus').length, 4);
  assert.equal(s.finalResults.people[0].points, 420);
  assert.equal(s.phase, 'awards');
  assert.ok(
    s.finalResults.teams.every(
      (t) => t.points === s.teams.find((v) => v.id === t.id).score && t.points >= 0,
    ),
  );
  assert.equal(s.finalResults.people.filter((p) => p.rank === 1).length, 4);
  assert.deepEqual(standings4(JSON.parse(JSON.stringify(s))), s.finalResults);
  for (const step of Object.keys(CLOSING)) {
    act();
    assert.equal(s.closingStep, step);
    assert.equal(s.endsAt, 0);
    if (step === 'prayer') {
      act('back');
      assert.equal(s.closingStep, 'verse');
      act();
    }
  }
  act();
  assert.equal(s.phase, 'closed');
  assert.throws(() => act());
});
