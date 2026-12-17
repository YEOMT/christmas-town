import { build } from 'esbuild';
import { readFile, writeFile, mkdir, cp, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { extname } from 'node:path';
import { BUILD_ID, PROTOCOL_VERSION } from '../dist/firebase-config.js';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const read = async (file) => (await readFile('dist/' + file, 'utf8')).replaceAll('\r\n', '\n');
const json = (content) => JSON.stringify(content).replaceAll('<', '\\u003c');
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
if (pkg.version !== BUILD_ID) throw Error('package version and build id disagree');
const stamp = JSON.parse(await read('town-build.json'));
if (stamp.version !== BUILD_ID || stamp.protocol !== PROTOCOL_VERSION)
  throw Error('protocol stamp mismatch');
await mkdir('release', { recursive: true });
// Deterministic vendored WebGL module for a static server without import maps.
await build({
  entryPoints: ['node_modules/three/build/three.module.js'],
  format: 'esm',
  bundle: true,
  minify: true,
  outfile: 'dist/assets/three.module.js',
});
await cp('node_modules/three/LICENSE', 'dist/assets/THREE-LICENSE.txt');
await build({
  entryPoints: ['node_modules/peerjs/dist/bundler.mjs'],
  format: 'esm',
  bundle: true,
  minify: true,
  outfile: 'dist/assets/peer.module.js',
});
const packages = [
  'peerjs',
  'peerjs-js-binarypack',
  '@msgpack/msgpack',
  'eventemitter3',
  'sdp',
  'webrtc-adapter',
];
const peerLicenses = await Promise.all(
  packages.map(async (name) => {
    const file = name === 'webrtc-adapter' ? 'LICENSE.md' : 'LICENSE';
    return (
      name +
      '\n' +
      (await readFile('node_modules/' + name + '/' + file, 'utf8')).replaceAll('\r\n', '\n')
    );
  }),
);
await writeFile('dist/assets/PEER-LICENSES.txt', peerLicenses.join('\n\n'));
const files = [
  'assets/PEER-LICENSES.txt',
  'assets/FONT-LICENSE.txt',
  'assets/LUCIDE-LICENSE.txt',
  'assets/QRCODE-LICENSE.txt',
  'assets/THREE-LICENSE.txt',
  'vendor/cannon-es.LICENSE',
];
const notices = (
  await Promise.all(files.map(async (name) => name + '\n\n' + (await read(name))))
).join('\n\n');
await writeFile('dist/assets/LICENSES.txt', notices);
const assets = {};
const media = {
  m4a: 'audio/mp4',
  woff2: 'font/woff2',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  png: 'image/png',
  svg: 'image/svg+xml',
};
const data = async (key) =>
  'data:' +
  (media[extname(key).slice(1)] || 'text/plain') +
  ';base64,' +
  (/\.(svg|txt|LICENSE)$/i.test(key)
    ? Buffer.from(await read(key))
    : await readFile('dist/' + key)
  ).toString('base64');
for (const name of (await readdir('dist/art')).sort())
  assets['art/' + name] = await data('art/' + name);
for (const key of ['assets/first-noel.m4a', 'vendor/cannon-es.LICENSE', 'assets/THREE-LICENSE.txt'])
  assets[key] = await data(key);
let html = await read('index.html');
const styleFiles = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"\s*\/>/g)].map(
  (r) => r[1],
);
let css = (await Promise.all(styleFiles.map(read))).join('\n');
css = css.replace(
  "url('assets/PretendardVariable.woff2')",
  "url('" + (await data('assets/PretendardVariable.woff2')) + "')",
);
html = html
  .replace(/<link rel="stylesheet".*?>/g, '')
  .replaceAll('assets/star.svg', await data('assets/star.svg'));
const libs = (await Promise.all(['assets/lucide.min.js', 'assets/qrcode.min.js'].map(read))).join(
  '\n;\n',
);
const out = await build({
  entryPoints: ['dist/app.js'],
  write: false,
  bundle: true,
  format: 'esm',
  target: 'es2022',
  minify: true,
  legalComments: 'inline',
  charset: 'utf8',
});
const app = out.outputFiles[0].text;
if (/import\.meta\.url/.test(app)) throw Error('Unbundled asset URL');
const safe = (js) => js.replaceAll(/<\/script/gi, '<\\/script');
html = html
  .replace(/<script defer src="assets\/[^"]+"><\/script>/g, '')
  .replace("import('./app.js').catch", () => '(async()=>{\n' + safe(app) + '\n})().catch')
  .replace(
    '<script type="module">',
    () =>
      '<style>' +
      css +
      '</style>\n<script>' +
      safe(libs) +
      '\n;window.townAssets=' +
      json(assets) +
      ';window.townLicenses=' +
      json(notices) +
      ';</script>\n<script type="module">',
  );
if (html.includes("import('./app.js')") || /src="(art|assets)\//.test(html))
  throw Error('Unbundled resource');
const file = 'Christmas-Town-' + BUILD_ID + '.html';
const hash = cryptoHash(html);
let revision = 'source-archive';
try {
  revision = execFileSync('git', ['rev-parse', 'HEAD'], {
    encoding: 'utf8',
    windowsHide: true,
  }).trim();
} catch {}
function cryptoHash(input) {
  return createHash('sha256').update(input).digest('hex');
}
await writeFile('release/' + file, html);
await cp('dist', 'release/pages', { recursive: true });
await writeFile('release/LICENSES.txt', notices);
await writeFile('release/SHA256SUMS.txt', hash + '  ' + file + '\n');
const info = {
  file,
  version: BUILD_ID,
  protocol: PROTOCOL_VERSION,
  revision,
  bytes: Buffer.byteLength(html),
  sha256: hash,
  dependencies: pkg.devDependencies,
};
await writeFile('release/build.json', JSON.stringify(info, null, 2) + '\n');
console.log(info);
