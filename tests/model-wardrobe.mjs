import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { BUILD_ID } from '../dist/firebase-config.js';
import { mkdir } from 'node:fs/promises';
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--no-proxy-server'],
});
const p = await b.newPage({
  viewport: { width: 1300, height: 800 },
  hasTouch: true,
  reducedMotion: 'reduce',
  offline: true,
});
p.setDefaultTimeout(26000);
const errors = [];
p.on('pageerror', (e) => {
  errors.push(e.message);
  console.log(e.message);
});
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 320));
});
const dir = 'test-results/models/';
await mkdir(dir, { recursive: true });
async function shot(tag) {
  await p.waitForTimeout(430);
  await p.screenshot({ path: dir + tag + '.jpg', quality: 94 });
}
const tap = (name) => p.getByRole('button', { name, exact: true }).tap();
const tab = (i) => p.locator('.wardrobe-tabs button').nth(i).tap();
const model = (name) => tap('캐릭터 선택 ' + name);
async function snap(name) {
  await p.waitForTimeout(270);
  await p.locator('.wardrobe-stage').screenshot({ path: dir + name + '.png' });
}
try {
  await p.goto(new URL('../release/Christmas-Town-' + BUILD_ID + '.html', import.meta.url).href);
  await p.locator('.event-solo').click();
  await p.waitForSelector('.wardrobe-model[data-render="3d"]');
  assert.deepEqual(await p.locator('.wardrobe-species button').allTextContents(), [
    '남자',
    '여자',
    '로봇',
    '고양이',
    '강아지',
    '토끼',
  ]);
  await p.locator('.wardrobe-name input').fill('성탄별');
  for (const [i, name] of ['남자', '강아지', '고양이', '토끼', '여자', '로봇'].entries()) {
    await model(name);
    await snap('model' + i);
    if (i === 4) await shot('girl');
  }
  await tab(2);
  await tap('표정 화면 하트 눈');
  await tab(1);
  await tap('불빛 색 분홍');
  await shot('robot');
  await tab(0);
  await model('여자');
  await tab(1);
  await tap('헤어스타일 포니테일');
  await tab(3);
  await tap('겨울옷 리본 원피스');
  await tap('오른쪽으로 돌려 보기');
  await snap('ponytail');
  await tap('왼쪽으로 돌려 보기');
  await tab(0);
  await model('로봇');
  await tab(2);
  assert.equal(
    await p.getByRole('button', { name: '표정 화면 하트 눈' }).getAttribute('aria-pressed'),
    'true',
  );
  await tab(0);
  await model('여자');
  await p.locator('.wardrobe-submit').tap();
  await p.waitForSelector('#village[data-render="3d"]');
  await p.waitForFunction(() => performance.getEntriesByName('town:sceneReady').length > 0);
  const data = await p.evaluate(() => JSON.parse(localStorage.getItem('town-appearance')));
  assert.equal(data.species, 'girl');
  assert.equal(data.coat, 'pinafore');
  assert.equal(data.hairStyle, 'tuft');
  await shot('desktop');
  await p.setViewportSize({ width: 390, height: 774 });
  await shot('mobile');
  assert.deepEqual(errors, []);
  console.log(
    'PASS six models, custom LED, separate wardrobe memory, ponytail, dress, 3D desktop and phone',
  );
} catch (e) {
  await shot('fail');
  throw e;
} finally {
  await p.close();
  await b.close();
}
