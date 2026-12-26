'use strict';
(() => {
  const $ = (sel) => document.querySelector(sel),
    screen = $('#screen'),
    modal = $('dialog'),
    toast = $('output');
  let store;
  try {
    store = window.localStorage;
  } catch {}
  const s = Pot.load(store, navigator.language);
  let w = Words[s.lang],
    view,
    game,
    ctx,
    hero,
    aim = 180,
    picking = false,
    fx = [],
    shake = 0,
    audio,
    timer,
    adTimer,
    closeAction,
    stored = true;
  const icons = {
    coin: '<circle cx="12" cy="12" r="10" fill="#ffb71b"/><circle cx="12" cy="12" r="7" stroke="#ffeb72"/><path fill="#fff9a5" stroke="none" d="M12 5L14 10 19 12 14 14 12 19 10 14 5 12 10 10Z"/>',
    play: '<path fill="#fffce1" d="M5 3Q5 1 8 3L21 11Q22 12 21 13L8 21Q5 23 5 20Z"/>',
    pause: '<path stroke-width="5" d="M8 5V19 M16 5V19"/>',
    back: '<path stroke-width="3" d="M14 5L7 12 14 19M7 12H21"/>',
    free: '<path stroke-width="3" d="M12 12C4 -1 -2 19 6 17C10 17 14 7 18 7C26 5 20 25 12 12Z"/>',
    sound:
      '<path d="M3 9H7L13 4V20L7 15H3Z" fill="#f39a38"/><path d="M16 9Q19 12 16 15 M19 5Q25 12 19 19"/>',
    mute: '<path d="M3 9H7L13 4V20L7 15H3Z" fill="#f39a38"/><path d="M16 9L22 15 M22 9L16 15"/>',
    map: '<path fill="#ffc867" d="M2 6L8 3 16 6 22 3V18L16 21 8 18 2 21Z"/><path d="M8 3V18M16 6V21" opacity=".4"/><path fill="#ff5641" d="M12 15Q2 3 12 2Q22 3 12 15Z"/><circle cx="12" cy="7" r="1"/>',
    daily:
      '<rect fill="#65d1c8" x="3" y="5" width="18" height="17" rx="3"/><path d="M3 10H21M8 2V7M16 2V7"/><path stroke="#fff" stroke-width="3" d="M8 15L11 18 16 13"/>',
    shop: '<path fill="#ffc64e" d="M4 9H20V21H4Z"/><path fill="#ff6048" d="M5 3H19L22 10Q19 14 16 10Q12 14 8 10Q5 14 2 10Z"/><path fill="#82dcd2" d="M9 21V15H15V21Z"/>',
    album:
      '<rect fill="#bf8bf0" x="4" y="2" width="16" height="20" rx="2"/><path d="M8 2V22"/><path fill="#ffda49" d="M14 6L16 10 19 11 16 13 14 17 12 13 9 11 12 10Z"/>',
    locked:
      '<rect x="5" y="10" width="14" height="11" rx="2" fill="#d2a479"/><path d="M8 10V7A4 4 0 0 1 16 7V10 M12 14V17"/>',
    stir: '<path d="M4 8A9 9 0 1 1 3 14 M4 3V9H10 M8 14C9 21 20 10 12 10" stroke-width="3" stroke="#077e82"/>',
    ladle: '<path fill="#65d1c8" d="M2 12H13L19 2Q22 1 22 4L16 15Q12 27 2 15Z"/>',
    upgrade: '<path fill="#ffc133" d="M12 2L22 13H16V21H8V13H2Z"/>',
    blast:
      '<path fill="#ff5438" d="M2 20Q11 18 12 8Q17 2 21 9Q22 20 2 20Z"/><path fill="#58b357" d="M14 5L18 5 19 2 21 6 22 10Z"/>',
    life: '<path fill="#f65b52" d="M12 21C-9 6 9 -1 12 7C16 -2 32 7 12 21Z"/>',
    best: '<path fill="#ffbb20" d="M6 3H18Q18 15 12 15Q6 15 6 3ZM12 15V20H7H17M6 5H2Q2 12 9 12 M18 5H22Q22 12 15 12"/>',
  };
  const icon = (k) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="#432334" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    icons[k] +
    '</svg>';
  const btn = (id, label, cls = '', disabled = false) =>
    '<button data-id="' +
    id +
    '" class="' +
    cls +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    label +
    '</button>';
  const round = (id, k) =>
    '<button aria-label="' + w[id] + '" data-id="' + id + '">' + k + '</button>';
  const coin = icon('coin'),
    money = () =>
      '<div class="money" aria-label="' +
      w.coins +
      '">' +
      coin +
      '<span>' +
      s.coins +
      '</span></div>';
  const mini = (t) => '<canvas data-t="' + t + '"></canvas>';
  const star = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

  function drawMini(root) {
    root.querySelectorAll('[data-t]').forEach((el) => {
      const c = Art.context(el, 80, 80);
      Art.food(c, +el.dataset.t, 40, 41, 33, 0, el.dataset.skin || s.food);
    });
  }
  function tell(msg) {
    clearTimeout(timer);
    toast.textContent = msg;
    timer = setTimeout(() => (toast.textContent = ''), 1850);
  }
  function persist() {
    stored = Pot.save(store, s);
  }
  function tone(freq = 480, dur = 0.1) {
    if (s.mute || !window.AudioContext) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') audio.resume();
      const osc = audio.createOscillator(),
        gain = audio.createGain(),
        t = audio.currentTime;
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.frequency.value = freq;
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, t + dur);
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.start();
      osc.stop(t + dur);
    } catch {}
  }
  function dismiss() {
    clearInterval(adTimer);
    modal.close();
    closeAction = null;
  }
  function popup(html, onBack = dismiss) {
    dismiss();
    modal.innerHTML = html;
    closeAction = onBack;
    drawMini(modal);
    modal.showModal();
    modal.scrollTop = 0;
  }
  function help() {
    popup(
      '<h2>' +
        w.help +
        '</h2><p>' +
        w.intro +
        '</p><div class="example">' +
        mini(0) +
        ' + ' +
        mini(0) +
        ' → ' +
        mini(1) +
        '</div><p>' +
        w.how +
        '</p><p>' +
        w.stars +
        '</p>' +
        btn('privacy', w.privacy) +
        btn('close', w.ok, 'gold'),
    );
  }
  function nav() {
    const ready = Pot.daily(s).list.some((q) => !q.claimed && q.count >= q.target);
    return (
      '<nav>' +
      ['map', 'daily', 'shop', 'album']
        .map((k) =>
          btn(
            k,
            icon(k) + w[k] + (ready && k === 'daily' ? '<i class="dot"></i>' : ''),
            view === k ? 'active' : '',
          ),
        )
        .join('') +
      '</nav>'
    );
  }
  function settings() {
    return (
      round('language', s.lang === 'en' ? 'ES' : 'EN') +
      round(s.mute ? 'sound' : 'mute', icon(s.mute ? 'mute' : 'sound'))
    );
  }
  function show(page = 'home') {
    dismiss();
    view = page;
    game = hero = null;
    toast.textContent = '';
    persist();
    document.documentElement.lang = s.lang;
    document.title = w.name;
    screen.className = page;
    const id = Pot.unlocked(s);
    if (page === 'home') {
      screen.innerHTML =
        '<header>' +
        money() +
        round('help', '?') +
        settings() +
        '</header><div class="cover"><canvas class="logo" aria-label="' +
        w.name +
        '"></canvas><canvas class="hero"></canvas></div><div class="best">' +
        icon('best') +
        w.best +
        ' · ' +
        s.best +
        '</div>' +
        btn('start-' + id, icon('play') + w.play + ' · ' + id, 'play') +
        btn('start-0', icon('free') + w.free, 'endless') +
        nav();
      const logo = Art.context($('.logo'), 360, 150);
      Art.text(logo, w.title[0], 180, 42, 64, Art.cream, 316);
      Art.text(logo, w.title[1], 180, 105, 86, Art.gold, 302);
      hero = Art.context($('.hero'), 360, 308);
      if (!stored) tell(w.local);
      return;
    }
    screen.innerHTML =
      '<header>' +
      round('back', icon('back')) +
      '<h1>' +
      w[page] +
      '</h1><div class="spacer"></div>' +
      money() +
      '</header><section class="panel">' +
      { map: mapPage, daily: dailyPage, shop: shopPage, album: albumPage }[page]() +
      '</section>' +
      nav();
    drawMini(screen);
    if (page === 'map')
      $('.panel').scrollTop = Math.max(
        0,
        $('.active.stop').offsetTop -
          $('.panel').offsetTop -
          150 +
          $('.active.stop').offsetParent.offsetTop,
      );
  }
  function mapPage() {
    const id = Pot.unlocked(s);
    return (
      '<h3>' +
      Object.values(s.stars).reduce((a, b) => a + b, 0) +
      ' / 180 ★</h3>' +
      w.zones
        .map((zone, z) => {
          let stops = '',
            points = [];
          for (let i = 0; i < 10; i++) {
            const n = z * 10 + i + 1,
              x = 50 + 28 * Math.sin(i * 1.15),
              y = 13 + i * 21,
              boss = i === 9;
            points.push(x + ',' + y);
            stops +=
              '<button class="stop ' +
              (boss ? 'boss ' : '') +
              (n === id ? 'active' : '') +
              '" style="top:' +
              y / 2.15 +
              '%;left:' +
              x +
              '%" data-id="start-' +
              n +
              '" ' +
              (n > id ? 'disabled' : '') +
              '>' +
              n +
              '<small>' +
              (n > id ? icon('locked') : s.stars[n] ? star(s.stars[n]) : boss ? w.boss : '') +
              '</small></button>';
          }
          return (
            '<h3 class="zone">' +
            (z + 1) +
            ' · ' +
            zone +
            '</h3><div class="route"><svg viewBox="0 0 100 215" preserveAspectRatio="none"><polyline points="' +
            points.join(' ') +
            '" fill="none" stroke="#de9756" stroke-width="6" stroke-linejoin="round"/><polyline points="' +
            points.join(' ') +
            '" fill="none" stroke="#fff5cf" stroke-width="1" stroke-dasharray="3"/></svg>' +
            stops +
            '</div>'
          );
        })
        .join('')
    );
  }
  function row(left, name, sub, right = '') {
    return (
      '<div class="row">' +
      left +
      '<div class="body"><strong>' +
      name +
      '</strong><div class="detail">' +
      sub +
      '</div></div>' +
      right +
      '</div>'
    );
  }
  function dailyPage() {
    const d = Pot.daily(s);
    return (
      '<h3>' +
      w.streak +
      ' · ' +
      s.streak +
      '</h3><p>' +
      w.reset +
      '</p>' +
      d.list
        .map((q, i) =>
          row(
            icon('daily'),
            w[q.kind],
            q.count + ' / ' + q.target,
            btn(
              'claim-' + i,
              q.claimed ? w.claimed : w.claim,
              'gold',
              q.claimed || q.count < q.target,
            ),
          ),
        )
        .join('') +
      '<h3>' +
      coin +
      ' ' +
      (20 + Math.min(10, s.streak + (s.last === d.day ? 0 : 1))) +
      ' + ' +
      icon('stir') +
      ' 1</h3>'
    );
  }
  function shopPage() {
    const left = Pot.CAP - Pot.daily(s).ads;
    function item(id) {
      const i = Pot.powers.indexOf(id),
        equipped = s.pot === id || s.food === id,
        owned = s.owned.includes(id);
      const label = equipped ? w.using : owned ? w.equip : coin + Pot.prices[id];
      const swatch = { copper: '#ff8725', sea: '#10c3ac', rose: '#f76194' };
      return row(
        i >= 0
          ? icon(id)
          : swatch[id]
            ? '<b style="color:' + swatch[id] + '">⬤</b>'
            : '<canvas data-t="4" data-skin="' + id + '"></canvas>',
        w[id] + (i >= 0 ? ' ×' + s.bag[id] : ''),
        i >= 0 ? w.tips[i] : '',
        btn('buy-' + id, label, 'gold', equipped || (!owned && s.coins < Pot.prices[id])),
      );
    }
    return (
      '<p>' +
      w.earn +
      ' · ' +
      w.adLeft +
      ' ' +
      left +
      '</p><div class="row rewards">' +
      btn('ad-coins', w.ad + ' +25 ' + coin, '', !left) +
      btn('ad-upgrade', w.ad + ' +1 ' + icon('upgrade'), '', !left) +
      '</div>' +
      [
        ['powers', Pot.powers],
        ['pots', Pot.groups.pot],
        ['skins', Pot.groups.food],
      ]
        .map(([key, items]) => '<h3>' + w[key] + '</h3>' + items.map(item).join(''))
        .join('')
    );
  }
  const bosses = [1, 4, 5, 6, 7, 11];
  function albumPage() {
    const card = (open, t, name, fact) =>
      '<div class="card">' +
      (open
        ? mini(t) + '<br>' + name + '<div class="detail">' + fact + '</div>'
        : icon('locked') + '<br>' + w.locked) +
      '</div>';
    return (
      '<h3>' +
      w.ingredients +
      ' · ' +
      Object.keys(s.seen).length +
      '/12</h3><p>' +
      w.discover +
      '</p><div class="grid">' +
      w.foodNames.map((n, i) => card(s.seen[i], i, n, w.facts[i])).join('') +
      '</div><h3>' +
      w.cards +
      '</h3><p>' +
      w.collect +
      '</p><div class="grid">' +
      w.zones
        .map(
          (z, i) =>
            card(s.stars[10 * i + 1], i * 2, z, w.places[i]) +
            card(s.stars[10 * i + 10], bosses[i], w.bosses[i], w[Pot.level(10 * i + 10).twist]),
        )
        .join('') +
      '</div>'
    );
  }
  function start(id) {
    dismiss();
    game = Pot.game(id);
    game.previous = s.best;
    view = 'game';
    aim = 180;
    picking = false;
    fx = [];
    shake = 0;
    const l = game.level;
    screen.className = 'game';
    screen.innerHTML =
      '<header>' +
      round('pause', icon('pause')) +
      '<h1 style="font-size:5cqw">' +
      (id ? w.level + ' ' + id : w.free) +
      '</h1><div class="spacer"></div>' +
      money() +
      round(s.mute ? 'sound' : 'mute', icon(s.mute ? 'mute' : 'sound')) +
      '</header><div class="stats"><div>' +
      w.score +
      '<strong id="score"></strong></div><div>' +
      (id ? (l.goal === 'score' ? w.goal : w[l.goal]) : w.best) +
      '<strong id="goal"></strong></div><div>' +
      w.next +
      '<canvas id="next"></canvas></div></div><div class="arena"><canvas id="board"></canvas></div><div class="hint"></div><div class="tools"></div>';
    const board = $('#board');
    ctx = Art.context(board, 360, 476);
    board.onpointerdown = (e) => {
      if (e.isPrimary) {
        board.setPointerCapture(e.pointerId);
        move(e);
      }
    };
    board.onpointermove = (e) => {
      if (e.isPrimary) move(e);
    };
    board.onpointerup = (e) => {
      if (!e.isPrimary || modal.open) return;
      move(e);
      if (picking) {
        const rect = board.getBoundingClientRect(),
          y = ((e.clientY - rect.top) * 476) / rect.height;
        power(
          'ladle',
          game.balls.find((b) => Math.hypot(b.x - aim, b.y - y) < Pot.radii[b.t] + 3),
        );
      } else release();
    };
    update();
    draw();
    if (l.boss)
      popup(
        '<h3>' +
          w.boss +
          ' · ' +
          w.zones[l.z] +
          '</h3>' +
          mini(bosses[l.z]) +
          '<h2>' +
          w.bosses[l.z] +
          '</h2><p>' +
          w[l.twist] +
          '</p><h3>' +
          w.score +
          ' · ' +
          l.target +
          '</h3><strong>' +
          coin +
          ' +' +
          l.reward +
          '</strong>' +
          btn('close', w.start, 'gold'),
        () => show('map'),
      );
  }
  function move(e) {
    const r = $('#board').getBoundingClientRect();
    aim = ((e.clientX - r.left) * 360) / r.width;
  }
  function hint() {
    const el = $('.hint');
    el.classList.toggle('warn', !!game.danger);
    const msg = game.danger
      ? w.danger + ' · ' + ((240 - game.danger) / 120).toFixed(1) + w.time
      : picking
        ? w.pick
        : game.level.id === 1 && !game.merges
          ? w.tutorial
          : game.level.twist
            ? w[game.level.twist]
            : w.aim;
    if (el.textContent !== msg) el.textContent = msg;
  }
  function update() {
    const l = game.level;
    $('#score').textContent = game.score;
    $('#goal').textContent = !l.id
      ? s.best
      : l.goal === 'tier'
        ? w.foodNames[l.target - 1]
        : game[l.goal] + ' / ' + l.target;
    const c = Art.context($('#next'), 48, 48);
    Art.food(c, game.next, 24, 25, 20, 0, s.food);
    $('.money span').textContent = s.coins;
    $('.tools').innerHTML = Pot.powers
      .slice(0, 4)
      .map((id) =>
        btn(
          'power-' + id,
          icon(id) +
            (picking && id === 'ladle' ? w.cancel : w[id]) +
            '<span class="qty">' +
            s.bag[id] +
            '</span>',
          picking && id === 'ladle' ? 'active' : '',
        ),
      )
      .join('');
    hint();
    persist();
  }
  function release() {
    const t = game.current;
    if (picking || !Pot.drop(game, aim)) return;
    s.seen[t] = true;
    Pot.advance(s, 'drops');
    tone(200);
    update();
  }
  function power(id, b) {
    if (!s.bag[id]) return tell(w.empty);
    if (id === 'ladle' && !b) {
      if (!game.balls.length) return tell(w.invalid);
      picking = !picking;
      update();
      return;
    }
    if (!Pot.use(game, s, id, b)) return tell(w.invalid);
    picking = false;
    tone(640, 0.2);
    shake = 4;
    update();
  }
  function merge(b, points) {
    s.seen[b.t] = true;
    if (game.merges % 3 === 0) s.coins++;
    s.best = Math.max(s.best, game.score);
    Pot.advance(s, 'score', points);
    Pot.advance(s, 'merges');
    tone(305 + 62 * b.t, 0.17);
    if (b.t === 11) {
      tell(w.foodNames[11] + '!');
      tone(1100, 0.7);
    }
    if (b.t >= 4) {
      shake = 7;
      navigator.vibrate?.(35);
    }
    const label = '+' + points + (game.combo > 1 ? ' ' + w.combo + ' ×' + game.combo : '');
    fx.push({ x: Math.min(280, Math.max(80, b.x)), y: b.y - 22, life: 1, label });
    for (let i = 0; i < (b.t === 11 ? 60 : 13); i++) {
      const angle = i * 2.4;
      fx.push({
        x: b.x,
        y: b.y,
        vx: Math.cos(angle) * 115,
        vy: Math.sin(angle) * 115 - 65,
        life: 0.7,
        color: ['#ff4936', '#fffddd', '#57cf48', '#ffbd15'][i % 4],
      });
    }
    update();
  }
  function draw(dt = 0) {
    const g = game,
      c = ctx,
      l = g.level;
    c.clearRect(0, 0, 360, 476);
    c.save();
    if (shake) {
      c.translate(Math.sin(shake * 8) * shake, 0);
      shake = Math.max(0, shake - dt * 32);
    }
    if (aim > 108) Art.chef(c, 53, 70, 0.4, performance.now() / 1000);
    else Art.chef(c, 306, 70, 0.4, performance.now() / 1000);
    Art.vessel(c, 180, Pot.rim, 378 - 2 * l.wall, Pot.floor - Pot.rim + 10, s.pot, true);
    const r = Pot.radii[g.current],
      x = Pot.X(g, aim);
    c.lineWidth = 2.5;
    c.setLineDash([6, 6]);
    c.strokeStyle = g.danger ? '#ff2828' : '#b14632';
    c.beginPath();
    c.moveTo(l.wall, Pot.rim);
    c.lineTo(360 - l.wall, Pot.rim);
    c.stroke();
    if (!picking) {
      let end = Pot.floor - r;
      for (const b of g.balls) {
        const dx = x - b.x,
          sum = r + Pot.radii[b.t];
        if (Math.abs(dx) < sum) end = Math.min(end, b.y - Math.sqrt(sum * sum - dx * dx));
      }
      c.strokeStyle = '#4d293b99';
      c.beginPath();
      c.moveTo(x, 38);
      c.lineTo(x, end);
      c.stroke();
      c.beginPath();
      c.arc(x, end, r, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = g.cool ? 0.45 : 1;
      Art.food(c, g.current, x, 38, r, 0, s.food);
      c.globalAlpha = 1;
    }
    c.setLineDash([]);
    for (const b of g.balls) Art.food(c, b.t, b.x, b.y, Pot.radii[b.t], b.a, s.food);
    for (const p of fx) {
      p.life -= dt;
      c.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
      if (p.label) {
        p.y -= dt * 64;
        Art.text(c, p.label, p.x, p.y, 21, Art.gold, 155);
      } else {
        p.x += p.vx * dt;
        p.vy += dt * 280;
        p.y += p.vy * dt;
        c.fillStyle = p.color;
        c.fillRect(p.x, p.y, 5, 5);
      }
    }
    fx = fx.filter((p) => p.life > 0);
    c.restore();
  }
  function result(won) {
    const g = game,
      l = g.level;
    let prize = 0;
    if (won) {
      prize = Pot.complete(s, g);
      Pot.advance(s, 'wins');
      tone(740, 0.45);
      persist();
    }
    const title = won ? (l.boss ? w.bossWin : w.win) : w.lost;
    let html =
      '<h2>' +
      title +
      '</h2>' +
      (l.boss ? mini(bosses[l.z]) + '<h3>' + w.bosses[l.z] + '</h3>' : '') +
      '<h3>' +
      w.score +
      ' · ' +
      g.score +
      '</h3>' +
      (g.score > g.previous ? '<h3>' + w.newBest + '</h3>' : '');
    if (won) {
      html +=
        '<div class="big outlined" style="color:#ffce29">' +
        star(Pot.rating(g)) +
        '</div><h3>' +
        coin +
        ' +' +
        prize +
        '</h3>';
      if (l.id === 60) html += '<h3>' + w.finish + '</h3>' + btn('start-0', w.free, 'gold');
      else html += btn('start-' + (l.id + 1), w.unlock, 'gold');
    } else if (!g.rescued) {
      html +=
        '<p>' +
        w.rescue +
        '</p>' +
        btn(
          'rescue',
          icon('life') +
            w.continue +
            ' · ' +
            (s.bag.life ? '×' + s.bag.life : coin + Pot.prices.life),
          'gold',
          !s.bag.life && s.coins < Pot.prices.life,
        );
      if (Pot.daily(s).ads < Pot.CAP) html += btn('ad-life', w.ad + ' + ' + icon('life'));
    }
    popup(
      html +
        btn('start-' + l.id, w.again) +
        '<div class="row">' +
        btn('map', w.map) +
        btn('home', w.home) +
        '</div>',
      () => show(),
    );
  }
  function rescue() {
    if (!s.bag.life && !Pot.buy(s, 'life')) return;
    power('life');
    dismiss();
  }
  function ad(kind) {
    if (Pot.daily(s).ads >= Pot.CAP) return tell(w.limit);
    const cancel = () => (kind === 'life' ? result(false) : dismiss());
    popup(
      '<h2>' +
        w.ad +
        '</h2><p>' +
        w.adInfo +
        '</p><h3>' +
        (kind === 'coins' ? coin + ' +25' : w[kind]) +
        '</h3><div class="big" id="count">5</div>' +
        btn('cancel', w.cancel),
      cancel,
    );
    let left = 5;
    adTimer = setInterval(() => {
      if (document.hidden) return;
      $('#count').textContent = --left;
      if (left) return;
      dismiss();
      if (!Pot.watch(s)) return cancel();
      if (kind === 'coins') s.coins += 25;
      else s.bag[kind]++;
      if (kind === 'life') rescue();
      else show('shop');
      persist();
      tell(w.complete);
    }, 1000);
  }
  function pause() {
    if (!game || modal.open) return;
    popup(
      '<h2>' +
        w.paused +
        '</h2><h3>' +
        w.recipe +
        '</h3><div class="recipe">' +
        w.foodNames.map((_, i) => mini(i)).join('') +
        '</div><p class="recipeAside">' +
        w.how +
        '</p><p>' +
        w.best +
        ' · ' +
        s.best +
        '</p>' +
        btn('close', w.resume, 'gold') +
        btn('start-' + game.level.id, w.again) +
        btn('map', w.map) +
        btn('home', w.home),
    );
  }
  function back() {
    if (modal.open) closeAction();
    else if (game) pause();
    else if (view !== 'home') show();
    else return false;
    return true;
  }
  document.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button || button.disabled) return;
    const [action, arg] = button.dataset.id.split('-');
    if (action !== 'mute') tone();
    switch (action) {
      case 'language':
        s.lang = s.lang === 'en' ? 'es' : 'en';
        w = Words[s.lang];
        show();
        break;
      case 'mute':
      case 'sound':
        s.mute = !s.mute;
        persist();
        if (game)
          button.outerHTML = round(s.mute ? 'sound' : 'mute', icon(s.mute ? 'mute' : 'sound'));
        else show();
        break;
      case 'back':
      case 'cancel':
        back();
        break;
      case 'home':
      case 'daily':
      case 'map':
      case 'shop':
      case 'album':
        show(action);
        break;
      case 'start':
        start(+arg);
        break;
      case 'power':
        power(arg);
        break;
      case 'pause':
        pause();
        break;
      case 'close':
        dismiss();
        break;
      case 'help':
        help();
        break;
      case 'privacy':
        popup('<h2>' + w.privacy + '</h2><p>' + w.policy + '</p>' + btn('help', w.back), help);
        break;
      case 'claim':
        if (Pot.claim(s, +arg)) {
          show('daily');
          tell(w.complete);
        }
        break;
      case 'buy': {
        const scroll = $('.panel').scrollTop;
        if (Pot.buy(s, arg)) {
          show('shop');
          $('.panel').scrollTop = scroll;
        }
        break;
      }
      case 'ad':
        ad(arg);
        break;
      case 'rescue':
        rescue();
        break;
    }
  });
  modal.oncancel = (e) => {
    e.preventDefault();
    back();
  };
  window.addEventListener('keydown', (e) => {
    if (modal.open) return;
    if (e.key === 'Escape') return void back();
    if (!game) return;
    if (e.code === 'KeyP') pause();
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) release();
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      aim = Pot.X(game, aim + (e.key === 'ArrowLeft' ? -10 : 10));
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  window.panchitoPot = { pause, back };
  let last = 0,
    acc = 0;
  function frame(now) {
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    if (hero && !modal.open) {
      hero.clearRect(0, 0, 360, 308);
      Art.hero(hero, 180, 178, 1.0, now / 1000);
    }
    if (game && !modal.open) {
      acc += dt * 120;
      while (acc >= 1) {
        acc--;
        Pot.step(game, merge);
        if (game.danger >= 240 || Pot.won(game)) {
          result(Pot.won(game));
          break;
        }
      }
      hint();
      draw(dt);
    }
    if ((view === 'daily' || view === 'shop') && !modal.open && s.daily.day !== Pot.day())
      show(view);
    requestAnimationFrame(frame);
  }
  show();
  requestAnimationFrame(frame);
  if (location.protocol !== 'file:' && 'serviceWorker' in navigator)
    navigator.serviceWorker.register('./sw.js');
})();
