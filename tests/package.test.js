const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
test('offline install contains every game asset and maskable icons have the declared dimensions', async () => {
  const files = fs
    .readdirSync('game', { recursive: true })
    .filter((f) => fs.statSync('game/' + f).isFile() && f !== 'sw.js');
  const events = {};
  let cached;
  vm.runInNewContext(fs.readFileSync('game/sw.js', 'utf8'), {
    self: {
      registration: { scope: 'https://example.test/panchito-pot/' },
      addEventListener: (k, handler) => (events[k] = handler),
    },
    caches: { open: async () => ({ addAll: (urls) => (cached = Array.from(urls)) }) },
  });
  await events.install({ waitUntil: (p) => p });
  assert.deepEqual(cached.sort(), ['./', ...files.map((f) => './' + f)].sort());
  const manifest = JSON.parse(fs.readFileSync('game/manifest.webmanifest'));
  assert.ok(manifest.icons.some((i) => i.purpose === 'maskable' && i.sizes === '512x512'));
  for (const icon of manifest.icons.filter((i) => i.type === 'image/png')) {
    const png = fs.readFileSync('game/' + icon.src);
    assert.equal(png.readUInt32BE(16) + 'x' + png.readUInt32BE(20), icon.sizes);
  }
});
test('no Android network or advertising identifier permission and manual workflows only', () => {
  const manifest = fs.readFileSync('adapters/android/app/src/main/AndroidManifest.xml', 'utf8');
  assert.doesNotMatch(manifest, /INTERNET|AD_ID/);
  for (const name of fs.readdirSync('.github/workflows')) {
    const text = fs.readFileSync('.github/workflows/' + name, 'utf8');
    assert.match(text, /on:\s+workflow_dispatch:/);
    assert.doesNotMatch(text, /\b(push|pull_request|schedule):/);
  }
});
