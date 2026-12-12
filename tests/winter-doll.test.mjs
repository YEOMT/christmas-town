import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene, Vector3 } from '../dist/assets/three.module.js';
import { newPlayer, setAppearance } from '../dist/room-core.js';
import { styleSets, modelDefaults, COATS, MODELS } from '../dist/character-styles.js';
import { normalizeLook, LOOK_OPTIONS } from '../dist/avatar.js';
import { makeDoll, animateDoll, dollStage } from '../dist/winter-doll.js';

test('six rigged models turn, walk with opposite limbs and sit facing the pulpit', () => {
  for (const [species] of LOOK_OPTIONS.species) {
    const doll = makeDoll({ species });
    for (const [direction, dx, dz] of [
      ['front', 0, 1],
      ['right', 1, 0],
      ['left', -1, 0],
      ['back', 0, -1],
    ]) {
      animateDoll(doll, { direction, snap: true, walking: true, step: Math.PI / 2 });
      const v = doll.root.getWorldDirection(new Vector3());
      assert.ok(Math.abs(v.x - dx) < 1e-6 && Math.abs(v.z - dz) < 1e-6);
      assert.ok(doll.legs[0].rotation.x * doll.arms[0].rotation.x < 0);
      assert.ok(doll.legs[0].rotation.x * doll.legs[1].rotation.x < 0);
    }
    animateDoll(doll, { direction: 'front', seated: true, chapel: true });
    const hip = doll.legs[0].getWorldPosition(new Vector3());
    const shoulder = doll.arms[0].getWorldPosition(new Vector3());
    const head = doll.head.getWorldPosition(new Vector3());
    const knee = doll.shins[0].getWorldPosition(new Vector3());
    assert.ok(doll.root.getWorldDirection(new Vector3()).z < -0.99);
    assert.ok(hip.z < -0.21 && Math.abs(hip.y - 0.54) < 0.066);
    assert.ok(knee.z < hip.z && Math.abs(knee.y - hip.y) < 0.02);
    assert.ok(shoulder.z < -0.22 && shoulder.y < 1.08 && head.y > 1.08);
    assert.ok(!doll.tail.visible);
    animateDoll(doll, { seated: false, direction: 'front', snap: true });
    assert.equal(doll.root.scale.x, 1);
    assert.ok(doll.tail.visible);
  }
});
test('thirty outfits share mesh batches, with no stale parts after an exit or a wardrobe change', () => {
  const scene = new Scene(),
    cast = dollStage(scene);
  for (let i = 0; i < 30; i++) {
    const look = Object.fromEntries(
      Object.entries(LOOK_OPTIONS).map(([name, opts]) => [name, opts[i % opts.length][0]]),
    );
    cast.add(i, look, new Vector3(i, 0, 0), { seated: true, chapel: true, emotion: 'love' });
  }
  cast.flush();
  assert.ok(scene.children.length <= 9);
  const count = (shape) =>
    scene.children.filter((m) => m.geometry.type === shape).reduce((n, m) => n + m.count, 0);
  assert.ok(count('TubeGeometry') > 0);
  assert.ok(
    scene.children.every((m) => m.isInstancedMesh && m.instanceMatrix.array.every(Number.isFinite)),
  );
  cast.add(0, { hat: 'none' }, new Vector3(), {});
  cast.flush();
  assert.equal(count('TubeGeometry'), 0);
  cast.flush();
  assert.ok(scene.children.every((m) => !m.count));
  cast.dispose();
  assert.equal(scene.children.length, 0);
});

test('saved fox and bear outfits migrate without changing names or palettes', () => {
  for (const [legacy, id] of [
    ['fox', 'cat'],
    ['bear', 'dog'],
  ]) {
    const prior = {
      species: legacy,
      name: '구름별',
      fur: '#bb562f',
      color: '#884499',
      coat: 'parka',
      hat: 'beanie',
      marking: 'blaze',
    };
    const saved = normalizeLook(prior);
    const player = newPlayer('member', prior);
    assert.equal(saved.species, id);
    assert.equal(player.species, id);
    assert.equal(player.name, prior.name);
    for (const key of ['fur', 'color', 'coat', 'hat', 'marking'])
      assert.equal(saved[key], player[key]);
    const copy = { ...prior };
    setAppearance(copy, { name: '구름꽃' });
    assert.equal(copy.species, id);
    assert.deepEqual(normalizeLook(copy), saved);
  }
});
test('new models, distinct styles and new clothes round trip over the room protocol', () => {
  assert.deepEqual(
    MODELS.map(([id]) => id),
    ['human', 'girl', 'robot', 'cat', 'dog', 'rabbit'],
  );
  const player = newPlayer('1', {});
  for (const [id] of MODELS) {
    const outfit = normalizeLook({ species: id });
    for (const [key, value] of Object.entries(modelDefaults[id])) assert.equal(outfit[key], value);
    for (const [coat] of COATS) {
      setAppearance(player, { ...outfit, coat });
      assert.deepEqual(normalizeLook(player), { ...outfit, coat });
    }
  }
  assert.notDeepEqual(styleSets('human'), styleSets('girl'));
  assert.deepEqual(normalizeLook({ species: 'invalid' }), normalizeLook({ species: 'human' }));
});
test('hands return to a neutral posture after a heart or clap', () => {
  const doll = makeDoll({ species: 'robot' });
  for (const emotion of ['clap', 'love']) {
    animateDoll(doll, { emotion, time: 2 });
    assert.notEqual(doll.arms[0].rotation.y, 0);
    animateDoll(doll, {});
    assert.equal(doll.arms[0].rotation.y, 0);
  }
});
