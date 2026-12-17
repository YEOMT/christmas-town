// Use an explicitly selected loopback emulator, or launch an isolated RTDB
// process on a free port. No production key or project identifier is needed.
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { readdir } from 'node:fs/promises';

async function jarFile() {
  const cache = join(homedir(), '.cache', 'firebase', 'emulators');
  const jars = (await readdir(cache).catch(() => []))
    .filter((f) => /^firebase-database-emulator-.*\.jar$/.test(f))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  return (
    process.env.FIREBASE_DATABASE_EMULATOR_JAR || (jars.length ? join(cache, jars.at(-1)) : '')
  );
}
async function start() {
  const external = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
  if (external) {
    if (!/^(?:127\.0\.0\.1|localhost):\d+$/.test(external)) throw Error('Loopback emulator only');
    return null;
  }
  const jar = await jarFile();
  if (!existsSync(jar))
    throw Error(
      'Set FIREBASE_DATABASE_EMULATOR_JAR to a local Firebase RTDB emulator JAR, or FIREBASE_DATABASE_EMULATOR_HOST to 127.0.0.1:PORT',
    );
  const probe = createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  process.env.FIREBASE_DATABASE_EMULATOR_HOST = '127.0.0.1:' + port;
  let home = process.env.JAVA_HOME;
  if (!home && process.platform === 'win32' && process.env.ProgramFiles) {
    const javaRoot = join(process.env.ProgramFiles, 'Java');
    const installed = (await readdir(javaRoot).catch(() => []))
      .filter((name) => /^jdk-/.test(name) && existsSync(join(javaRoot, name, 'bin/java.exe')))
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    if (installed.length) home = join(javaRoot, installed.at(-1));
  }
  const java = home ? join(home, 'bin', 'java') : 'java';
  const proc = spawn(java, ['-jar', jar, '--host', '127.0.0.1', '--port', String(port)], {
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let text = '',
    timer;
  try {
    await new Promise((resolve, reject) => {
      const listen = (chunk) => {
        text = (text + chunk).slice(-2048);
        if (text.includes('Listening at')) resolve();
      };
      proc.stdout.on('data', listen);
      proc.stderr.on('data', listen);
      proc.once('error', reject);
      proc.once('exit', () => reject(Error(text)));
      timer = setTimeout(() => reject(Error(text || 'Local emulator startup timed out.')), 90000);
    });
    for (let tries = 0; tries < 50; tries++) {
      const res = await fetch('http://127.0.0.1:' + port + '/.json?ns=demo-town-startup').catch(
        () => null,
      );
      if (res) {
        await res.text();
        return proc;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw Error('Local RTDB did not respond. ' + text);
  } catch (error) {
    proc.kill();
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
const emulator = await start();
try {
  if (
    process.argv.includes('--slow') ||
    process.argv.includes('--crowd') ||
    process.env.PARTY_BROWSER_ONLY === '1'
  )
    await import('./party-browser.mjs');
  else {
    await import('./host-ribbons-rules.emulator.mjs');
    await import('./tree-rules.emulator.mjs');
    await import('./firebase-rules.emulator.mjs');
    await import('./online-sdk.emulator.mjs');
    await import('./party-net.emulator.mjs');
  }
} finally {
  emulator?.kill();
}
