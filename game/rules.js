// Pure campaign, economy and simulation. One unit of time is one 120 Hz step.
const Pot = (() => {
  const ADS_MODE = 'test',
    KEY = 'panchito-pot-v1',
    CAP = 3;
  const radii = [13, 16, 19, 22, 25, 29, 33, 37, 41, 46, 52, 61];
  const powers = ['stir', 'ladle', 'upgrade', 'blast', 'life'];
  const prices = {
    stir: 18,
    ladle: 24,
    upgrade: 12,
    blast: 30,
    life: 40,
    sea: 100,
    rose: 130,
    disco: 85,
    sweet: 125,
  };
  const groups = { pot: ['copper', 'sea', 'rose'], food: ['fresh', 'disco', 'sweet'] };
  const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
  function level(id) {
    const z = id ? Math.floor((id - 1) / 10) : 0,
      n = id ? ((id - 1) % 10) + 1 : 0;
    const boss = n === 10;
    const goal = [
      'free',
      'merges',
      'tier',
      'drops',
      'score',
      'merges',
      'score',
      'tier',
      'drops',
      'score',
      'score',
    ][n];
    const target = {
      free: 0,
      merges: 2 + z * 4 + (n === 5 ? 4 : 0),
      tier: 4 + Math.floor(z / 2) + (n === 7 ? 1 : 0),
      drops: 9 + z * 6 + (n === 8 ? 6 : 0),
      score: 180 + z * 270 + Math.max(0, n - 4) * 50,
    }[goal];
    const twist = boss ? ['narrow', 'heavy', 'narrow', 'heavy', 'both', 'both'][z] : null;
    return {
      id,
      z,
      boss,
      goal,
      target,
      twist,
      wall: twist === 'narrow' || twist === 'both' ? 50 : 26,
      gravity: twist === 'heavy' || twist === 'both' ? 1730 : 1050,
      reward: boss ? 60 : 15 + z * 2,
    };
  }
  const levels = Array.from({ length: 60 }, (_, i) => level(i + 1));
  const unlocked = (s) => Math.min(60, 1 + levels.filter((l) => s.stars[l.id]).length);
  function won(g) {
    return (
      g.level.id !== 0 &&
      g[g.level.goal] >= g.level.target &&
      !g.danger &&
      !g.cool &&
      (g.level.goal !== 'drops' || g.balls.every((b) => b.age > 90))
    );
  }
  function rating(g) {
    if (!won(g)) return 0;
    return 1 + Number(!g.rescued) + Number(g.maxCombo >= 2 || g.drops <= 6);
  }
  function complete(s, g) {
    const { id, reward } = g.level,
      stars = rating(g);
    if (!stars || g.paid) return 0;
    g.paid = true;
    const coins = reward + stars * 3;
    s.stars[id] = Math.max(s.stars[id] || 0, stars);
    s.coins += coins;
    return coins;
  }
  function fresh(lang = 'en') {
    return {
      lang: lang.startsWith('es') ? 'es' : 'en',
      mute: false,
      coins: 0,
      best: 0,
      stars: {},
      seen: {},
      bag: { stir: 2, ladle: 2, upgrade: 2, blast: 1, life: 1 },
      owned: ['copper', 'fresh'],
      pot: 'copper',
      food: 'fresh',
      streak: 0,
      last: null,
    };
  }
  function load(storage, lang) {
    const s = fresh(lang);
    try {
      const v = JSON.parse(storage.getItem(KEY));
      if (
        !v ||
        !Array.isArray(v.owned) ||
        !v.stars ||
        !v.seen ||
        !v.bag ||
        !['en', 'es'].includes(v.lang)
      )
        return s;
      return { ...s, ...v, bag: { ...s.bag, ...v.bag } };
    } catch {
      return s;
    }
  }
  function save(storage, s) {
    try {
      storage.setItem(KEY, JSON.stringify(s));
      return true;
    } catch {
      return false;
    }
  }
  function buy(s, id) {
    const group = Object.keys(groups).find((k) => groups[k].includes(id));
    if (!group && !powers.includes(id)) return false;
    if (!group || !s.owned.includes(id)) {
      if (s.coins < prices[id]) return false;
      s.coins -= prices[id];
      if (group) s.owned.push(id);
      else s.bag[id]++;
    }
    if (group) s[group] = id;
    return true;
  }
  // Local civil day, independent of DST changes.
  const day = (d = new Date()) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  function daily(s, t = day()) {
    if (s.daily?.day !== t) {
      const list = ['merges', 'drops', 'score', 'wins'].map((kind, i) => ({
        kind,
        target: [6, 14, 400, 2][i] + (t % 4) * [2, 3, 50, 1][i],
        count: 0,
        claimed: false,
      }));
      list.splice(t % 4, 1);
      s.daily = { day: t, list, ads: 0 };
      if (s.last < t - 1) s.streak = 0;
    }
    return s.daily;
  }
  function advance(s, kind, n = 1, t = day()) {
    const q = daily(s, t).list.find((m) => m.kind === kind);
    if (q) q.count = Math.min(q.target, q.count + n);
  }
  function claim(s, i, t = day()) {
    const m = daily(s, t).list[i];
    if (!m || m.claimed || m.count < m.target) return 0;
    m.claimed = true;
    if (s.last !== t) {
      s.streak = s.last === t - 1 ? s.streak + 1 : 1;
      s.last = t;
    }
    const coins = 20 + Math.min(10, s.streak);
    s.coins += coins;
    s.bag.stir++;
    return coins;
  }
  function watch(s, t = day()) {
    const d = daily(s, t);
    if (ADS_MODE !== 'test' || d.ads >= CAP) return false;
    d.ads++;
    return true;
  }
  function roll(g) {
    return Math.floor(
      Math.random() * (g.level.id === 1 ? 1 : g.level.id === 2 ? 2 : g.drops < 8 ? 3 : 5),
    );
  }
  function game(id) {
    const g = {
      level: level(id),
      balls: [],
      cool: 0,
      danger: 0,
      score: 0,
      drops: 0,
      tier: 0,
      merges: 0,
      combo: 0,
      maxCombo: 0,
      chain: 0,
      rescued: false,
    };
    g.current = roll(g);
    g.next = roll(g);
    return g;
  }
  const ball = (t, x, y) => ({ t, x, y, vx: 0, vy: 0, a: 0, age: 0 });
  const X = (g, x, t = g.current) =>
    clamp(x, g.level.wall + radii[t], 360 - g.level.wall - radii[t]);
  function drop(g, x) {
    if (g.cool || g.danger >= 240) return false;
    g.balls.push(ball(g.current, X(g, x), 38));
    g.drops++;
    g.cool = g.level.goal === 'drops' && g.drops >= g.level.target ? 92 : 76;
    g.current = g.next;
    g.next = roll(g);
    return true;
  }
  const rim = 106,
    floor = 462;
  function bounds(g, b) {
    const r = radii[b.t],
      x = X(g, b.x, b.t);
    if (x !== b.x) {
      b.x = x;
      b.vx *= -0.24;
    }
    if (b.y > floor - r) {
      b.y = floor - r;
      b.vy = -Math.abs(b.vy) * 0.13;
      b.vx *= 0.95;
    }
    if (b.y < r) {
      b.y = r;
      b.vy = Math.abs(b.vy) * 0.2;
    }
  }
  function step(g, notify = () => {}) {
    if (g.cool) g.cool--;
    if (g.chain && !--g.chain) g.combo = 0;
    const a = g.balls;
    for (const b of a) {
      b.age++;
      b.vy = Math.min(680, b.vy + g.level.gravity / 120);
      b.vx *= 0.993;
      b.x += b.vx / 120;
      b.y += b.vy / 120;
      b.a = clamp(b.a + b.vx / 120 / radii[b.t], -0.55, 0.55) * 0.994;
      bounds(g, b);
    }
    for (let k = 0; k < 5; k++) {
      for (let i = 0; i < a.length; i++) {
        let b = a[i];
        for (let j = i + 1; j < a.length; j++) {
          const c = a[j],
            dx = c.x - b.x,
            dy = c.y - b.y,
            r = radii[b.t],
            s = radii[c.t],
            d2 = dx * dx + dy * dy;
          if (d2 >= (r + s) ** 2) continue;
          if (b.t === c.t && b.t < radii.length - 1) {
            const t = b.t + 1;
            a[i] = b = ball(t, (b.x + c.x) / 2, (b.y + c.y) / 2);
            a.splice(j--, 1);
            b.vy = -90;
            g.chain = 110;
            g.maxCombo = Math.max(g.maxCombo, ++g.combo);
            const points = 10 * t * Math.min(g.combo, 8);
            g.score += points;
            g.merges++;
            g.tier = Math.max(g.tier, t + 1);
            notify(b, points);
            continue;
          }
          const d = Math.sqrt(d2),
            nx = d ? dx / d : 1,
            ny = d ? dy / d : 0;
          const w = (s * s) / (r * r + s * s),
            overlap = r + s - d;
          b.x -= nx * overlap * w;
          b.y -= ny * overlap * w;
          c.x += nx * overlap * (1 - w);
          c.y += ny * overlap * (1 - w);
          const impulse = Math.min(0, (c.vx - b.vx) * nx + (c.vy - b.vy) * ny) * 1.08;
          b.vx += nx * impulse * w;
          b.vy += ny * impulse * w;
          c.vx -= nx * impulse * (1 - w);
          c.vy -= ny * impulse * (1 - w);
        }
        bounds(g, b);
      }
    }
    g.danger = a.some((b) => b.age > 90 && b.y - radii[b.t] < rim) ? g.danger + 1 : 0;
  }
  function use(g, s, id, b) {
    if (!s.bag[id]) return false;
    switch (id) {
      case 'life':
        if (g.rescued || g.danger < 240) return false;
        g.balls.sort((a, b) => a.y - b.y);
        g.balls.splice(0, Math.ceil(g.balls.length * 0.45));
        g.rescued = true;
        g.danger = 0;
        break;
      case 'stir':
        if (!g.balls.length) return false;
        g.balls.forEach((p, i) => {
          p.vy = -260 - Math.random() * 160;
          p.vx = (i % 2 ? 1 : -1) * 350;
        });
        break;
      case 'blast':
        if (!g.balls.some((p) => p.t < 3)) return false;
        g.balls = g.balls.filter((p) => p.t >= 3);
        break;
      case 'ladle':
        if (!g.balls.includes(b)) return false;
        g.balls.splice(g.balls.indexOf(b), 1);
        break;
      case 'upgrade':
        if (g.current >= radii.length - 2) return false;
        g.current++;
        break;
      default:
        return false;
    }
    s.bag[id]--;
    return true;
  }
  return {
    ADS_MODE,
    CAP,
    radii,
    powers,
    prices,
    groups,
    level,
    levels,
    unlocked,
    won,
    rating,
    complete,
    fresh,
    load,
    save,
    buy,
    day,
    daily,
    advance,
    claim,
    watch,
    game,
    ball,
    X,
    drop,
    rim,
    floor,
    step,
    use,
  };
})();
if (typeof module !== 'undefined') module.exports = Pot;
