// Never deploy here. Compare the entire rules document, not individual version literals.
import { readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { resolve, dirname, relative, isAbsolute } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { createParty } from '../dist/party-core.js';
import { hostBank } from '../dist/covenant-host.js';
import { firebaseConfig, BUILD_ID } from '../dist/firebase-config.js';

const json = (path) => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
const canonical = (v) =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(
        Object.keys(v)
          .sort()
          .map((k) => [k, canonical(v[k])]),
      )
    : Array.isArray(v)
      ? v.map(canonical)
      : v;
function digest(v) {
  return createHash('sha256')
    .update(JSON.stringify(canonical(v)))
    .digest('hex');
}
const project = 'dsclimb100',
  endpoint = 'https://dsclimb100-default-rtdb.firebaseio.com';
assert.equal(firebaseConfig.projectId, project);
assert.equal(firebaseConfig.databaseURL, endpoint);
assert.equal(json('firebase.json').database.rules, 'database.rules.json');
const expected = json('database.rules.json'),
  sha = digest(expected);
const s = createParty([{ id: 'check', name: 'check' }], { check: 't0' }, hostBank());
assert.equal(s.config.edition, 404);
assert.equal(s.sceneVersion, 404);
assert.equal(json('package.json').version, BUILD_ID);
assert.equal(json('dist/town-build.json').version, BUILD_ID);
assert.equal(expected.rules['.write'], false);
assert.equal(expected.rules['.read'], false);
console.log(
  'App',
  BUILD_ID,
  'edition',
  s.config.edition,
  'scene',
  s.sceneVersion,
  'rules SHA256',
  sha,
);
const [mode, arg, backup] = process.argv.slice(2);
function pending(reason) {
  console.error('운영 검증 대기 · ' + reason);
  process.exit(1);
}
if (mode === '--release' && !process.env.FIREBASE_RULES_TOKEN) {
  if (!arg || arg !== sha) pending('인증된 조회 또는 운영 재조회 파일과 일치한 SHA256 필요');
  console.log('Manual production readback acknowledged for this release.');
} else if (mode === '--live' || mode === '--release' || mode === '--file') {
  let live;
  if (mode === '--file') live = json(arg);
  else {
    const token = process.env.FIREBASE_RULES_TOKEN;
    if (!token) pending('운영 조회 인증 필요');
    const r = await fetch(endpoint + '/.settings/rules.json', {
      headers: { Authorization: 'Bearer ' + token },
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
    });
    if (!r.ok) pending('운영 조회 실패 HTTP ' + r.status);
    const raw = await r.text();
    live = JSON.parse(raw);
    if (mode === '--live' && arg === '--backup') {
      const rel = relative(realpathSync('.'), realpathSync(dirname(resolve(backup))));
      if (!isAbsolute(rel) && !/^\.\.(?:[\\/]|$)/.test(rel)) throw Error('저장소 밖에 백업하세요.');
      writeFileSync(backup, raw, { flag: 'wx', mode: 0o600 });
    }
  }
  if (digest(live) !== sha) pending('전체 규칙 불일치 · 조회본 ' + digest(live));
  console.log('MATCH', mode === '--file' ? 'file' : 'dsclimb100-default-rtdb', sha);
} else if (mode) throw Error('Unknown check option');
