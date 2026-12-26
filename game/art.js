// All illustrations use local coordinates so the same art scales to launcher and store sizes.
const Art = (() => {
  const ink = '#432334',
    cream = '#fff5cf',
    gold = '#ffcc38',
    tau = Math.PI * 2;
  let c;
  function context(canvas, w, h, scale = Math.min(3, devicePixelRatio || 1)) {
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.lineJoin = ctx.lineCap = 'round';
    return ctx;
  }
  function at(ctx, x, y, s = 1, a = 0) {
    c = ctx;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.rotate(a);
  }
  function fill(color, stroke = 0, edge = ink) {
    if (color) {
      c.fillStyle = color;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = stroke;
      c.strokeStyle = edge;
      c.stroke();
    }
  }
  function oval(x, y, w, h, f, l = 0, e) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, tau);
    fill(f, l, e);
  }
  function box(x, y, w, h, r, f, l = 0, e) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    fill(f, l, e);
  }
  function path(d, f, l = 0, e = ink) {
    const p = new Path2D(d);
    if (f) {
      c.fillStyle = f;
      c.fill(p);
    }
    if (l) {
      c.lineWidth = l;
      c.strokeStyle = e;
      c.stroke(p);
    }
  }
  function grad(y, h, ...colors) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function shine(x, y, r) {
    at(c, x, y, r);
    path('M0 -1 Q.15 -.12 .83 0 Q.14 .11 0 1 Q-.11 .14 -.83 0 Q-.13 -.12 0 -1', '#fffad1');
    c.restore();
  }
  const hues = [
    ['#ff927c', '#bc3246'],
    ['#fffde0', '#d5a4e3'],
    ['#f4afff', '#9542cb'],
    ['#ffad48', '#ff5030'],
    ['#ff6750', '#d61737'],
    ['#fff475', '#ffab19'],
    ['#b8e850', '#389842'],
    ['#ffda44', '#f98a20'],
    ['#f1b36b', '#b76035'],
    ['#ffbc65', '#de5924'],
    ['#ffb4b3', '#ed5668'],
    ['#ffcb36', '#fa4325'],
  ];
  function food(ctx, t, x, y, r, a = 0, skin = 'fresh') {
    at(ctx, x, y, r / 30, a);
    const [hi, lo] = hues[t],
      paint = grad(-26, 55, hi, lo);
    const green = '#41af54';
    if (t === 0)
      path('M-26 -9 C-14 -41 31 -32 29 3 C28 26 5 37 -6 23 C-10 13 -35 14 -26 -9Z', paint, 3);
    else if (t === 1 || t === 2) {
      path('M0 -33 Q0 -22 16 -17 C46 1 21 33 0 28 C-23 33 -45 1 -16 -17 Q-4 -22 0 -33Z', paint, 3);
      path('M-4 -19 Q-30 8 -8 26 M5 -19 Q30 9 9 26', null, 2, '#79397766');
      if (t === 2) path('M-4 -23 L-10 -35 L0 -30 L10 -35 L5 -22', green, 2);
    } else if (t === 7) {
      path('M-24 -19 Q-15 12 17 -21 L26 -25 Q32 7 13 23 Q-23 40 -30 -10Z', paint, 3);
      path('M-20 -4 Q-2 9 17 -11', null, 2, '#fff57b');
    } else if (t === 9) {
      path('M9 -15 L16 -24 C13 -36 26 -38 28 -30 C39 -27 33 -15 25 -18 L17 -9Z', cream, 3);
      oval(-3, 4, 26, 25, paint, 3);
    } else if (t === 11) {
      box(-31, -12, 62, 41, [6, 6, 23, 23], paint, 3);
      oval(0, -11, 31, 13, cream, 3);
      oval(0, -10, 26, 9, '#f89418');
      for (let j = -1; j < 2; j++)
        oval(j * 14, -12 + j * 3, 6, 5, [green, '#ff493c', '#ffec67'][j + 1], 1.6);
    } else {
      oval(0, 0, 29, 29, paint, 3);
      if (t === 4 || t === 3)
        path(
          'M-4 -24 Q-24 -29 -19 -12 L-6 -16 L0 -8 L7 -17 L21 -12 Q20 -23 4 -24 L8 -33 L-1 -35Z',
          green,
          2.4,
        );
      if (t === 5) {
        for (let j = -1; j <= 1; j++)
          for (let k = 0; k < 3; k++) box(j * 10 - 4, -21 + k * 9, 8, 7, 3, '#fff8a8aa');
        path('M-28 -7 Q-32 32 0 30 Q31 32 29 -9 L15 16 L0 25 L-16 16Z', green, 2);
      }
      if (t === 6) {
        oval(0, 1, 23, 24, '#e1f790');
        oval(0, 10, 14, 14, '#a25432', 2);
      }
      if (t === 8) path('M-21 -13 L-12 -18 M8 -17 L19 -12 M-12 19 L-5 22', null, 3, '#954528');
      if (t === 10) {
        oval(-3, 0, 24, 27, null, 4, '#ffdec0');
        oval(8, -13, 6, 5, cream);
      }
    }
    if (skin === 'sweet') {
      path('M-24 -12 Q0 -40 24 -12 Q14 -1 5 -9 Q-3 -1 -10 -9 Q-16 -3 -24 -12', '#ffc1df', 2);
      oval(0, -23, 7, 7, '#f44368', 2);
    }
    c.translate(0, t === 7 ? 10 : t === 11 ? 9 : 4);
    for (const i of [-1, 1]) {
      oval(i * 16, 5, 4.6, 2.8, '#fe7274');
      oval(i * 10, -1, 3.5, 5, ink);
      oval(i * 10 - 1, -3, 1.2, 1.6, 'white');
    }
    path('M-4 4 Q0 10 4 4', null, 2.5);
    if (skin === 'disco') {
      box(-22, -7, 19, 12, 5, '#2f244d', 2);
      box(3, -7, 19, 12, 5, '#2f244d', 2);
      path('M-3 -3 H3', null, 3);
      path('M-16 0 L-12 -4 M10 0 L14 -4', null, 2, '#76fbee');
    }
    if (t !== 7) oval(-17, -16, 4, 2.8, '#ffffff99');
    c.restore();
  }
  function chef(ctx, x, y, s, time = 0) {
    at(ctx, x, y, s, Math.sin(time * 2) * 0.032);
    const green = grad(-72, 132, '#c2ef43', '#68cf3d', '#27a763');
    // Wooden spoon and grip
    at(c, 92, 6, 1, 0.4 + Math.sin(time * 3) * 0.09);
    box(-6, -75, 12, 117, 6, '#f49333', 4);
    oval(0, -76, 18, 29, '#ffbd55', 4);
    oval(0, -78, 11, 19, '#c56327');
    oval(-2, -76, 9, 15, '#eb903a');
    c.restore();
    oval(0, 56, 68, 55, cream, 5);
    path('M-54 25 Q0 52 49 25 L26 52 L0 60 L-24 51Z', '#f84432', 4);
    path('M-40 41 Q-95 17 -81 55 L-60 62 L-75 76 Q-42 78 -40 41', '#ff4a37', 4);
    oval(75, 27, 21, 22, green, 4);
    path('M69 13 Q78 7 86 18 M67 26 Q82 21 88 34', null, 2.5);
    // Toque
    at(c, -16, -61, 1, -0.19);
    path(
      'M-45 15 L-50 -14 C-90 -18 -73 -74 -35 -61 C-28 -100 31 -98 33 -62 C78 -78 91 -22 51 -15 L46 15Z',
      grad(-69, 82, 'white', '#ffe9bb'),
      5,
    );
    path('M-28 -15 L-33 -33 M23 -14 L26 -35 M-5 -14 L-5 -43', null, 6, '#efcc9e');
    box(-51, -17, 102, 30, 9, '#fffdf0', 4);
    c.restore();
    // Cheeks, brow, eyes
    path(
      'M-60 12 Q-85 -16 -61 -41 Q-57 -83 -16 -64 Q20 -86 38 -50 Q49 -21 46 9 Q14 68 -60 12Z',
      green,
      5,
    );
    for (let i = 0; i < 2; i++) {
      const ex = -40 + i * 43;
      oval(ex, -31, 18, 25, '#fffdf4', 3);
      if (time % 4 > 3.84) path('M' + (ex - 9) + ' -25 q9 -7 19 0', null, 5);
      else {
        oval(ex + 4, -26, 10, 16, ink);
        oval(ex + 7, -33, 4, 5, 'white');
      }
      at(c, ex, -56, 1, i ? 0.2 : -0.24);
      path('M-10 0 Q-3 -6 7 -3', null, 5);
      c.restore();
    }
    path('M-51 1 Q-27 76 34 41 L60 6Z', '#fff0a1', 4);
    path('M-47 3 Q-21 59 33 29 L48 4Z', '#681e38', 4);
    path('M-24 30 Q-13 12 13 34 Q-6 42 -24 30', '#ff6e76');
    path('M-33 9 L-23 27 L-13 14 M15 15 L23 29 L32 12', 'white', 2);
    path(
      'M-57 6 Q-65 -14 -39 -10 Q-10 -8 13 -21 Q39 -39 53 -24 Q81 -28 80 -2 Q77 25 42 18 Q-24 23 -45 6',
      green,
      4,
    );
    oval(44, -11, 4, 6, ink);
    oval(66, -10, 3, 5, ink);
    oval(29, -15, 8, 3, '#fdff9d');
    oval(-55, -5, 10, 6, '#ff9765');
    oval(-70, 46, 21, 20, green, 4);
    path('M-81 42 L-82 51 M-69 41 L-69 53', null, 3);
    c.restore();
  }
  const pots = {
    copper: ['#ffce65', '#f66a26', '#9c2a22'],
    sea: ['#96ffe0', '#1ac1ab', '#056987'],
    rose: ['#ffb6df', '#ef4e93', '#9a2c56'],
  };
  function vessel(ctx, x, y, w, h, skin, open) {
    at(ctx, x, y);
    const [a, b, d] = pots[skin];
    for (let i of [-1, 1]) box(i * (w / 2 - 1) - 15, 12, 30, 32, 11, d, 4);
    box(-w / 2, 0, w, h, [12, 12, w * 0.23, w * 0.23], grad(0, h, a, b, b, d), 5);
    if (open) {
      box(
        -w / 2 + 9,
        0,
        w - 18,
        h - 18,
        [4, 4, 38, 38],
        grad(0, h, '#ffeab4', '#ffc468', '#ee8238'),
        3,
        d,
      );
      for (let i = 0; i < 22; i++)
        oval(Math.sin(i * 54) * (w / 2 - 26), 30 + i * 14, 3 + (i % 6), 3 + (i % 6), '#fffdea40');
    } else {
      path('M-87 26 Q-83 79 -49 86', null, 9, '#ffe893aa');
      oval(0, 56, 32, 28, d, 3);
      oval(0, 54, 29, 26, gold, 3);
      path('M0 33 L6 46 L22 48 L10 59 L13 73 L0 66 L-13 73 L-10 59 L-22 48 L-6 46Z', cream, 2);
    }
    box(-w / 2 - 7, -9, w + 14, 22, 10, grad(-9, 22, a, a, b), 4);
    if (open) {
      box(-w / 2 + 9, -12, w - 18, 28, 0, '#ffeab4');
    }
    c.restore();
  }
  function hero(ctx, x, y, s, t = 0) {
    at(ctx, x, y, s);
    oval(0, 118, 136, 15, '#76362744');
    chef(c, -8, -41, 0.86, t);
    vessel(c, 0, 12, 214, 108, 'copper', false);
    for (const [id, px, py, r, a] of [
      [6, -116, -45, 22, -0.3],
      [2, 123, -28, 24, 0.2],
      [4, -47, 0, 34, -0.25],
      [1, 7, 0, 29, 0.15],
      [5, 54, 3, 26, 0.3],
      [0, -123, 67, 18, 0.4],
    ]) {
      food(c, id, px, py + Math.sin(t * 2 + id) * 4, r, a);
    }
    for (const [px, py] of [
      [-130, -91],
      [86, -123],
      [-85, 92],
      [125, 36],
      [151, -66],
      [-80, -6],
    ])
      shine(px, py, 8 + 3 * Math.sin(t * 4 + px));
    c.restore();
  }
  function badge(ctx, x, y, s) {
    at(ctx, x, y, s);
    for (let i = 0; i < 18; i++) {
      c.rotate(tau / 18);
      path('M0 0 L-60 -470 H60Z', '#fff89932');
    }
    chef(c, 0, -1, 1.15);
    vessel(c, 0, 68, 234, 112, 'copper', false);
    food(c, 4, -79, 64, 38, -0.3);
    food(c, 5, 83, 73, 34, 0.25);
    c.restore();
  }
  function text(ctx, msg, x, y, size, color, limit = 320) {
    at(ctx, x, y);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '1000 ' + size + 'px "Arial Black",system-ui,sans-serif';
    c.strokeStyle = ink;
    c.lineWidth = size * 0.16;
    c.strokeText(msg, 0, 2, limit);
    c.strokeText(msg, 0, 0, limit);
    c.fillStyle = color;
    c.fillText(msg, 0, 0, limit);
    c.restore();
  }
  return { context, food, hero, chef, vessel, badge, text, shine, ink, cream, gold };
})();
