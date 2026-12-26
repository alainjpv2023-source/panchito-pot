const { test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('../game/rules');
const locales = require('../game/words');
function run(g, n) {
  for (let i = 0; i < n; i++) P.step(g);
}
test('all eleven equal pairs merge exactly once, including the finale', () => {
  for (let i = 0; i < 11; i++) {
    const g = P.game(0);
    g.balls = [P.ball(i, 130, 220), P.ball(i, 145, 220)];
    const events = [];
    P.step(g, (b, pts) => events.push([b.t, pts]));
    assert.deepEqual(events, [[i + 1, 10 * (i + 1)]]);
    assert.equal(g.balls.length, 1);
    assert.equal(g.tier, i + 2);
  }
});
test('different tiers and two final stews collide but stay separate', () => {
  for (const t of [10, 11]) {
    const g = P.game(0);
    g.balls = [P.ball(t, 110, 200), P.ball(11, 150, 200)];
    run(g, 130);
    assert.equal(g.merges, 0);
    assert.ok(g.balls[1].x - g.balls[0].x >= P.radii[t] + 60);
  }
});
test('a chain scores a multiplier, then expires', () => {
  const g = P.game(0);
  g.balls = [0, 0, 1].map((t) => P.ball(t, 170, 240));
  run(g, 2);
  assert.equal(g.maxCombo, 2);
  assert.equal(g.score, 50);
  run(g, 120);
  assert.equal(g.combo, 0);
});
test('walls, drop cooldown, gravity and floor', () => {
  const g = P.game(1);
  assert.ok(P.drop(g, -999));
  assert.equal(P.drop(g, 100), false);
  run(g, 150);
  const b = g.balls[0];
  assert.equal(b.x, 39);
  assert.ok(Math.abs(b.y + 13 - P.floor) < 1);
  assert.equal(P.X(g, 500), 321);
});
test('overflow exempts incoming pieces then requires two continuous seconds', () => {
  const g = P.game(0);
  const b = P.ball(0, 170, 35);
  g.balls.push(b);
  function high(n) {
    for (let i = 0; i < n; i++) {
      b.y = 35;
      b.vy = 0;
      P.step(g);
    }
  }
  high(90);
  assert.equal(g.danger, 0);
  high(239);
  assert.equal(g.danger, 239);
  b.y = 200;
  P.step(g);
  assert.equal(g.danger, 0);
  high(240);
  assert.equal(g.danger, 240);
  assert.equal(P.drop(g, 100), false);
});
test('the six zones have all goals and a boss every ten', () => {
  assert.equal(P.levels.length, 60);
  for (let i = 0; i < 6; i++) {
    const zone = P.levels.slice(i * 10, i * 10 + 10);
    assert.equal(new Set(zone.map((l) => l.goal)).size, 4);
    for (const l of zone) {
      assert.equal(l.z, i);
      assert.equal(l.boss, l.id % 10 === 0);
      if (l.boss) {
        assert.ok(l.wall > 26 || l.gravity > 1050);
        assert.ok(l.reward > zone[0].reward);
      }
    }
  }
});
test('narrow pots constrain drops, heavy pots change the fall', () => {
  const games = [10, 20, 60].map((id) => P.game(id));
  for (const g of games) {
    g.current = 0;
    P.drop(g, 0);
    run(g, 20);
  }
  assert.ok(games[0].balls[0].x > games[1].balls[0].x);
  assert.ok(games[1].balls[0].y > games[0].balls[0].y);
  assert.equal(games[2].level.twist, 'both');
});
test('all goals gate progression, retain stars, pay once per run, cap at 60', () => {
  const s = P.fresh();
  for (const l of P.levels) {
    assert.equal(P.unlocked(s), l.id);
    const g = P.game(l.id);
    g[l.goal] = l.target - 1;
    assert.equal(P.won(g), false);
    g[l.goal]++;
    g.maxCombo = 2;
    assert.equal(P.rating(g), 3);
    assert.equal(P.complete(s, g), l.reward + 9);
    assert.equal(P.complete(s, g), 0);
    assert.equal(s.stars[l.id], 3);
  }
  assert.equal(P.unlocked(s), 60);
  assert.equal(P.won(P.game(0)), false);
});
test('no win while overflowing or mid-drop, stars reward efficiency', () => {
  const g = P.game(3);
  g.drops = g.level.target;
  g.rescued = true;
  assert.equal(P.rating(g), 1);
  g.rescued = false;
  assert.equal(P.rating(g), 2);
  g.danger = 10;
  assert.equal(P.rating(g), 0);
  g.danger = 0;
  g.cool = 2;
  assert.equal(P.rating(g), 0);
});
test('local day, three deterministic distinct missions, resets and streak break', () => {
  assert.equal(P.day(new Date(2026, 4, 3, 23)), P.day(new Date(2026, 4, 3, 1)));
  const s = P.fresh();
  for (const day of [45, 46, 49]) {
    const d = P.daily(s, day);
    assert.deepEqual(d, P.daily(P.fresh(), day));
    assert.equal(new Set(d.list.map((m) => m.kind)).size, 3);
    d.list.forEach((m, i) => {
      assert.equal(P.claim(s, i, day), 0);
      P.advance(s, m.kind, 9999, day);
      assert.equal(P.claim(s, i, day), day === 46 ? 22 : 21);
      assert.equal(P.claim(s, i, day), 0);
    });
    assert.equal(s.streak, day === 46 ? 2 : 1);
  }
  assert.equal(s.bag.stir, 11);
});
test('purchase only with earned balance, equip owned skins for free', () => {
  const s = P.fresh();
  assert.equal(P.buy(s, 'life'), false);
  assert.equal(P.buy(s, 'unknown'), false);
  s.coins = 225;
  for (const id of ['sea', 'disco', 'life', 'fresh', 'disco']) assert.ok(P.buy(s, id));
  assert.deepEqual([s.coins, s.pot, s.food, s.bag.life], [0, 'sea', 'disco', 2]);
});
test('power-ups spend only on valid targets, rescue once per run', () => {
  const g = P.game(0),
    s = P.fresh();
  assert.equal(P.use(g, s, 'blast'), false);
  g.current = 1;
  P.use(g, s, 'upgrade');
  assert.equal(g.current, 2);
  g.balls = [1, 2, 3, 4, 5].map((t) => P.ball(t, 100, 100 + t * 40));
  assert.ok(P.use(g, s, 'stir'));
  assert.ok(g.balls[0].vy < 0);
  assert.ok(P.use(g, s, 'ladle', g.balls[3]));
  assert.ok(P.use(g, s, 'blast'));
  assert.deepEqual(
    g.balls.map((b) => b.t),
    [3, 5],
  );
  g.danger = 240;
  assert.ok(P.use(g, s, 'life'));
  assert.equal(g.danger, 0);
  assert.equal(g.balls.length, 1);
  g.danger = 240;
  s.bag.life++;
  assert.equal(P.use(g, s, 'life'), false);
});
test('only simulated rewards are available and daily cap persists', () => {
  const s = P.fresh();
  assert.equal(P.ADS_MODE, 'test');
  assert.deepEqual(
    [1, 2, 3, 4].map(() => P.watch(s, 10)),
    [true, true, true, false],
  );
  assert.ok(P.watch(s, 11));
});
test('save and reload progress, fall back for corrupt or absent storage', () => {
  const s = P.fresh('es-DO');
  const store = {
    setItem(k, v) {
      this[k] = v;
    },
    getItem(k) {
      return this[k];
    },
  };
  s.stars[1] = 3;
  s.mute = true;
  P.watch(s);
  assert.ok(P.save(store, s));
  assert.deepEqual(P.load(store, 'en'), s);
  assert.equal(P.save(null, s), false);
  assert.equal(P.load(null, 'es-MX').lang, 'es');
  assert.deepEqual(P.load({ getItem: () => '{oops' }), P.fresh());
});
test('locale parity for every label, ingredient, zone, boss, fact and item', () => {
  const { en, es } = locales;
  assert.deepEqual(Object.keys(en).sort(), Object.keys(es).sort());
  for (const [key, val] of Object.entries(en)) {
    if (Array.isArray(val)) assert.equal(es[key].length, val.length);
    for (const word of [val, es[key]].flat()) assert.ok(word.trim());
  }
  for (const key of [...P.powers, ...Object.values(P.groups).flat()]) assert.ok(en[key]);
  assert.equal(en.foodNames.length, P.radii.length);
  assert.equal(es.zones.length, 6);
});
test('all 60 levels can be cleared by real drops without spending inventory', (t) => {
  let seed = 312;
  t.mock.method(Math, 'random', () => (seed = (seed * 48271) % 2147483647) / 2147483647);
  for (const l of P.levels) {
    const g = P.game(l.id);
    for (let i = 0; i < 200; i++) {
      const match = g.balls.filter((b) => b.t === g.current).sort((a, b) => a.y - b.y)[0];
      P.drop(g, match?.x || 65 + Math.random() * 230);
      run(g, 115);
      if (g.danger >= 240 || P.won(g)) break;
    }
    assert.ok(P.won(g), 'Level ' + l.id);
  }
});
