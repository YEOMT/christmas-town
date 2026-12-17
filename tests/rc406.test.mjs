import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createParty, advance } from '../dist/party-core.js';
import { hostBank } from '../dist/covenant-host.js';

test('reserved lobby seats do not reduce scores while absent', () => {
  const bank = hostBank();
  const state = createParty([], {}, bank, { gated: true });
  const players = [{ id: 'guest', name: '한별' }];
  const next = (s, cmd = {}) =>
    advance(
      s,
      { type: 'next', phaseId: s.phaseId, ...cmd },
      { bank, inputs: {}, players, hostId: 'host', now: Date.now() },
    );
  const a = next(state, { teams: { guest: 't2', wait: 't3', host: 't4' } });
  assert.deepEqual(a.roster, { guest: 't2' });
  assert.deepEqual(a.reserved, { wait: 't3' });
  players.push({ id: 'wait', name: '샛별' });
  const b = next({ ...a, phase: 'result', review: false, ledger: [{ void: false }] });
  assert.deepEqual(b.roster, { guest: 't2', wait: 't3' });
  assert.equal(b.round, 2);
});
test('Pages waits for an authorized full comparison, even when app and rules exist', () => {
  const check = (...args) =>
    spawnSync(process.execPath, ['scripts/check-firebase.mjs', ...args], {
      encoding: 'utf8',
      env: { ...process.env, FIREBASE_RULES_TOKEN: '' },
    });
  const result = check('--file', 'database.rules.json');
  assert.equal(result.status, 0);
  assert.equal(check('--file', 'firebase.json').status, 1);
  assert.equal(check('--release').status, 1);
  assert.equal(check('--release', '404').status, 1);
  assert.equal(check('--release', result.stdout.match(/[a-f0-9]{64}/)[0]).status, 0);
});
