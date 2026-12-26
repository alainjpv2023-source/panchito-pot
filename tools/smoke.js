// Serve the exact web build under the Pages path. No test hooks ship in the game.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(process.env.POT_ROOT || 'dist/panchito-pot');
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
};
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const file = path.resolve(root, url.pathname.slice('/panchito-pot/'.length) || 'index.html');
  if (
    !url.pathname.startsWith('/panchito-pot/') ||
    !file.startsWith(root + path.sep) ||
    !fs.existsSync(file)
  ) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader('Content-Type', types[path.extname(file)]);
  fs.createReadStream(file).pipe(res);
});
async function run() {
  const browser = await require('./browser')();
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      locale: 'en-US',
    });
    const url = 'http://127.0.0.1:' + server.address().port + '/panchito-pot/';
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.location().url + ' ' + m.text());
    });
    p.on('request', (req) => {
      if (!req.url().startsWith(url)) errors.push(req.url());
    });
    p.setDefaultTimeout(5500);
    const btn = (id) => p.locator('[data-id="' + id + '"]:visible').last();
    const tap = async (id) => {
      await btn(id).tap();
    };
    const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('panchito-pot-v1')));
    async function layout() {
      const result = await p.evaluate(() => {
        const root = document.querySelector('dialog[open]') || document.querySelector('#screen');
        return [...root.querySelectorAll('button, .panel, #board, header, .stats, nav, .hint')]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.left < -0.5 ||
              r.right > innerWidth + 0.5 ||
              r.width <= 0 ||
              r.height <= 0 ||
              el.scrollWidth > el.clientWidth + 2 ||
              (!el.closest('.panel,dialog') && r.bottom > innerHeight + 1)
            );
          })
          .map((el) => el.outerHTML.slice(0, 80));
      });
      assert.deepEqual(result, []);
    }
    await p.goto(url);
    await layout();
    await p.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await tap('help');
    await tap('privacy');
    await tap('help');
    await tap('close');
    await tap('start-1');
    await layout();
    const r = await p.locator('#board').boundingBox();
    for (const x of [0.3, 0.3, 0.7, 0.7]) {
      await p.touchscreen.tap(r.x + r.width * x, r.y + r.height * 0.6);
      await p.waitForTimeout(950);
    }
    await btn('start-2').waitFor();
    assert.equal((await save()).stars[1], 3);
    await tap('map');
    assert.equal(await btn('start-3').isDisabled(), true);
    await tap('start-2');
    await tap('power-upgrade');
    await p.keyboard.press('ArrowLeft');
    await p.keyboard.press('Space');
    await p.waitForTimeout(950);
    await tap('power-stir');
    await tap('pause');
    await tap('start-2');
    await tap('pause');
    await tap('home');
    assert.equal((await save()).bag.stir, 1);
    console.log('PASS touch win, stars, locks, keyboard, inventory, restart');
    await tap('language');
    await tap('mute');
    await p.reload();
    assert.equal(await p.locator('html').getAttribute('lang'), 'es');
    assert.equal((await save()).mute, true);
    await layout();
    for (const key of ['map', 'album', 'daily', 'shop']) {
      await tap(key);
      await layout();
    }
    const coins = (await save()).coins;
    await tap('ad-coins');
    await tap('cancel');
    assert.equal((await save()).coins, coins);
    await tap('ad-coins');
    await p.locator('dialog').waitFor({ state: 'hidden', timeout: 7500 });
    assert.equal((await save()).coins, coins + 25);
    await tap('buy-upgrade');
    assert.equal((await save()).coins, coins + 13);
    console.log(
      'PASS Spanish, audio setting, all menu layouts, cancel and complete test ad, purchase',
    );
    await p.evaluate(() => {
      const s = Pot.load(localStorage);
      for (let i = 1; i < 60; i++) s.stars[i] = 3;
      s.coins = 300;
      const q = Pot.daily(s).list[0];
      Pot.advance(s, q.kind, q.target);
      Pot.save(localStorage, s);
    });
    await p.reload();
    await tap('daily');
    await tap('claim-0');
    assert.equal((await save()).streak, 1);
    await tap('shop');
    await tap('buy-sea');
    await tap('buy-disco');
    assert.equal((await save()).food, 'disco');
    assert.equal((await save()).pot, 'sea');
    await tap('map');
    await tap('start-60');
    await p.waitForTimeout(220);
    await layout();
    assert.match(await p.locator('dialog').innerText(), /Sancocho/);
    await tap('close');
    await layout();
    await tap('pause');
    await tap('home');
    // Isolate late-run states in this browser context, using the normal physics/result path.
    await p.evaluate(() => {
      const original = Pot.game;
      Pot.game = (id) => {
        const g = original(id);
        if (id === 60) g.score = g.level.target;
        else {
          const b = Pot.ball(1, 125, 90);
          b.age = 101;
          g.balls = [b];
          g.danger = 239;
        }
        return g;
      };
    });
    await tap('start-60');
    await tap('close');
    await btn('start-0').waitFor();
    assert.equal((await save()).stars[60], 3);
    await tap('start-0');
    await tap('rescue');
    assert.equal((await save()).bag.life, 0);
    console.log('PASS mission claim, both skins, boss intro, completion, overflow rescue');
    await p.context().setOffline(true);
    await p.reload();
    await tap('start-0');
    await layout();
    await p.mouse.click(175, 405);
    await p.waitForTimeout(950);
    await tap('power-ladle');
    const box = await p.locator('#board').boundingBox();
    await p.touchscreen.tap(175, box.y + box.height * 0.936);
    assert.equal((await save()).bag.ladle, 1);
    await p.keyboard.press('Space');
    await p.waitForTimeout(800);
    await tap('power-blast');
    assert.equal((await save()).bag.blast, 0);
    await p.goto(url + 'privacy.html');
    await p.goto(url + 'support.html');
    assert.match(await p.title(), /Support/);
    assert.deepEqual(errors, []);
    console.log(
      'PASS offline reload, mouse, ladle, blast, legal pages, zero external requests or console errors',
    );
  } finally {
    await browser.close();
  }
}
server.listen(0, '127.0.0.1', () =>
  run()
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(() => server.close()),
);
