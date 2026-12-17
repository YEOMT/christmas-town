// Real Chrome decode and native loop. Verify node lifetime without relying on system volume.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const role of ['host', 'guest']) {
    const p = await browser.newPage({
      viewport: role === 'host' ? { width: 1366, height: 768 } : { width: 390, height: 844 },
    });
    let downloads = 0;
    await p.route('https://audio.test/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/')
        return route.fulfill({ contentType: 'text/html', body: '<button>Start</button>' });
      if (!['/carol-audio.js', '/local-assets.js', '/assets/first-noel.m4a'].includes(path))
        return route.abort();
      const audio = path.endsWith('m4a');
      if (audio) downloads++;
      return route.fulfill({
        contentType: audio ? 'audio/mp4' : 'text/javascript',
        body: await readFile('dist' + path),
      });
    });
    await p.goto('https://audio.test/');
    await p.evaluate(async (role) => {
      const { createCarolAudio, musicSettings } = await import('./carol-audio.js');
      const settings = musicSettings(role, (k, d) => d);
      window.records = [];
      window.oscs = 0;
      class Monitor extends AudioContext {
        createBufferSource() {
          const src = super.createBufferSource();
          const entry = { src };
          records.push(entry);
          const connect = src.connect.bind(src),
            stop = src.stop.bind(src),
            start = src.start.bind(src);
          src.connect = (bus) => {
            entry.bus = bus;
            return connect(bus);
          };
          src.stop = () => {
            entry.stopped = true;
            stop();
          };
          src.start = (when, offset) => {
            entry.offset = offset;
            start(when, offset);
          };
          return src;
        }
        createOscillator() {
          window.oscs++;
          return super.createOscillator();
        }
      }
      window.player = createCarolAudio({ Audio: Monitor, preference: settings.enabled });
      document.querySelector('button').onclick = async () => {
        await player.unlock();
        window.started = true;
      };
    }, role);
    await p.click('button');
    await p.waitForFunction(() => window.started);
    assert.equal(await p.evaluate(() => player.enabled()), role === 'host');
    if (role === 'guest') {
      assert.equal(downloads, 0);
      await p.evaluate(() => player.preference(true));
    }
    await p.waitForFunction(() => records.length === 1);
    const info = await p.evaluate(async () => {
      const { src, bus } = records[0],
        clip = src.buffer;
      const test = new OfflineAudioContext(1, 48000, 24000);
      const loop = test.createBufferSource();
      loop.buffer = clip;
      loop.loop = src.loop;
      loop.connect(test.destination);
      loop.start(0, clip.duration - 0.3);
      const samples = (await test.startRendering()).getChannelData(0);
      const peak = samples.slice(10000).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
      return [clip.duration, clip.numberOfChannels, src.loop, peak];
    });
    assert.ok(Math.abs(info[0] - 125.88) < 0.2 && info[1] === 2 && info[2] && info[3] > 0.001);
    const level = () => p.evaluate(() => records[0].bus.gain.value);
    await p.waitForTimeout(600);
    const initial = await level();
    assert.ok(initial > 0);
    for (const stage of [
      'lobby',
      'verse',
      'quiz',
      'reveal',
      'board',
      'ready',
      'game',
      'result',
      'awards',
      'john',
      'prayer',
      'farewell',
      '',
    ]) {
      await p.evaluate((stage) => {
        player.area('cafe');
        for (let i = 0; i < 10; i++) player.stage(stage);
      }, stage);
      await p.waitForTimeout(stage === 'john' ? 1650 : 530);
      const factor = (await level()) / initial;
      assert.ok(
        Math.abs(
          factor -
            ({ verse: 0.2, ready: 0.68, game: 0, john: 0.055, prayer: 0, farewell: 0 }[stage] ?? 1),
        ) < 0.015,
        stage + ' ' + factor,
      );
    }
    assert.deepEqual(await p.evaluate(() => [records.length, oscs, !!records[0].stopped]), [
      1,
      0,
      false,
    ]);
    await p.evaluate(() => {
      player.pause(true);
      player.pause(false);
      player.pause(false);
    });
    await p.waitForFunction(() => records.length === 2);
    assert.ok(await p.evaluate(() => records[0].stopped && records[1].offset > 0));
    await p.evaluate(() => player.area('church'));
    await p.waitForFunction(() => oscs > 0);
    assert.deepEqual(await p.evaluate(() => [player.title, records[1].stopped]), [
      '고요한 밤 거룩한 밤',
      true,
    ]);
    await p.evaluate(() => player.select('드럼'));
    assert.equal(await p.evaluate(() => player.title), '기쁘다 구주 오셨네');
    await p.evaluate(() => player.area('plaza'));
    await p.waitForFunction(() => records.length === 3);
    await p.evaluate(() => player.destroy());
    assert.ok(await p.evaluate(() => records.every((r) => r.stopped)));
    assert.equal(downloads, 1);
    console.log(
      'PASS',
      role,
      info,
      'one fetch, continuous playback, scene gain, loop boundary, resume and chapel',
    );
    await p.close();
  }
} finally {
  await browser.close();
}
