// Render both arrangements with Chrome's Web Audio engine. No speakers or microphone.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const js = await readFile('dist/carol-audio.js', 'utf8');
  await mkdir('test-results/406', { recursive: true });
  for (const role of ['host', 'guest']) {
    const p = await browser.newPage({
      viewport: role === 'host' ? { width: 1366, height: 768 } : { width: 390, height: 844 },
    });
    await p.route('https://audio.test/**', (route) =>
      route.request().url().endsWith('js')
        ? route.fulfill({ contentType: 'text/javascript', body: js })
        : route.fulfill({ contentType: 'text/html', body: '<button>Start</button>' }),
    );
    await p.goto('https://audio.test/');
    await p.evaluate(async (role) => {
      const { createCarolAudio, musicSettings } = await import('./carol-audio.js');
      const settings = musicSettings(role, (k, d) => JSON.parse(localStorage.getItem(k)) ?? d);
      window.player = createCarolAudio({ preference: settings.enabled });
      document.querySelector('button').onclick = async () => {
        await player.unlock();
        window.started = true;
      };
      window.render = async (stage) => {
        const rate = 24000,
          duration = 76;
        const engine = new OfflineAudioContext(1, duration * rate, rate);
        let pump,
          clock = 0;
        class Audio {
          constructor() {
            return new Proxy(engine, {
              get(target, k) {
                if (k === 'currentTime') return clock;
                if (k === 'state') return 'running';
                const v = Reflect.get(target, k);
                return typeof v === 'function' ? v.bind(target) : v;
              },
            });
          }
        }
        const music = createCarolAudio({
          Audio,
          preference: true,
          setTimer: (f) => ((pump = f), 1),
        });
        music.stage(stage);
        await music.unlock();
        for (clock = 0; clock < duration; clock += 0.09) pump();
        const samples = (await engine.startRendering()).getChannelData(0);
        let peak = 0,
          quietest = 1;
        for (let i = 0; i < samples.length; i += rate * 4) {
          let energy = 0;
          for (const v of samples.subarray(i, i + rate * 4)) {
            peak = Math.max(peak, Math.abs(v));
            energy += v * v;
          }
          quietest = Math.min(quietest, Math.sqrt(energy / (rate * 4)));
        }
        const slice = samples.slice(0, rate * 10);
        const data = new Uint8Array(44 + slice.length * 2),
          view = new DataView(data.buffer);
        const str = (i, s) => data.set(new TextEncoder().encode(s), i);
        const int = (i, v) => view.setUint32(i, v, true);
        str(0, 'RIFF');
        int(4, data.length - 8);
        str(8, 'WAVEfmt ');
        int(16, 16);
        int(20, 65537);
        int(24, rate);
        int(28, 2 * rate);
        int(32, 1048578);
        str(36, 'data');
        int(40, slice.length * 2);
        slice.forEach((x, i) => view.setInt16(44 + i * 2, x * 32767, true));
        const chunks = [];
        for (let i = 0; i < data.length; i += 4096)
          chunks.push(String.fromCharCode(...data.subarray(i, i + 4096)));
        return { title: music.title, peak, quietest, clip: btoa(chunks.join('')) };
      };
    }, role);
    await p.click('button');
    await p.waitForFunction(() => window.started);
    assert.equal(await p.evaluate(() => player.enabled()), role === 'host');
    const mix = await p.evaluate(async () => {
      player.preference(true);
      const titles = [player.title];
      for (const phase of ['lobby', 'verse', 'quiz', 'game', 'awards', 'john', 'prayer', '']) {
        player.stage(phase);
        titles.push(player.title);
      }
      player.pause(true);
      player.pause(false);
      player.destroy();
      return titles;
    });
    assert.equal(mix[0], mix.at(-1));
    assert.equal(new Set(mix.slice(1, -1)).size, 1);
    assert.notEqual(mix[0], mix[1]);
    const { title, peak, quietest, clip } = await p.evaluate(
      (stage) => window.render(stage),
      role === 'host' ? 'lobby' : '',
    );
    assert.ok(peak < 0.94 && peak > 0.01 && quietest > 0.00001);
    await writeFile('test-results/406/' + role + '.wav', Buffer.from(clip, 'base64'));
    console.log('PASS', role, title, '76 s, peak', peak, 'minimum 4-second RMS', quietest);
  }
} finally {
  await browser.close();
}
