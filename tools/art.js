const fs = require('node:fs');
async function run() {
  const browser = await require('./browser')();
  try {
    const p = await browser.newPage();
    await p.addScriptTag({ path: 'game/art.js' });
    for (const [file, w, h, scale] of [
      ['game/icons/192.png', 192, 192, 1.22],
      ['game/icons/512.png', 512, 512, 1.22],
      ['game/icons/maskable.png', 512, 512, 0.94],
      ['store/feature-1024x500.png', 1024, 500, 1],
    ]) {
      const data = await p.evaluate(
        ({ w, h, scale }) => {
          const el = document.createElement('canvas'),
            c = Art.context(el, w, h, 1);
          c.fillStyle = '#0aa195';
          c.fillRect(0, 0, w, h);
          if (w === h) Art.badge(c, w / 2, h / 2, (scale * w) / 512);
          else {
            const g = c.createRadialGradient(725, 260, 50, 725, 260, 590);
            g.addColorStop(0, '#ffee75');
            g.addColorStop(1, '#06aba4');
            c.fillStyle = g;
            c.fillRect(0, 0, w, h);
            Art.hero(c, 753, 277, 1.51, 0);
            Art.text(c, 'Panchito’s', 292, 183, 103, Art.cream, 507);
            Art.text(c, 'Pot', 281, 315, 157, Art.gold, 419);
          }
          return el.toDataURL().split(',')[1];
        },
        { w, h, scale },
      );
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
    }
    fs.copyFileSync('game/icons/512.png', 'store/icon-512.png');
    fs.copyFileSync(
      'game/icons/192.png',
      'adapters/android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
    );
    fs.writeFileSync(
      'game/icons/pot.svg',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#0aa195"/><g stroke="#432334" stroke-width="3"><circle cx="24" cy="23" r="12" fill="#fc4930"/><circle cx="42" cy="23" r="10" fill="#ffec72"/><path d="M9 25H55Q55 55 40 55H24Q9 55 9 25Z" fill="#fc722a"/><rect x="5" y="23" width="54" height="7" rx="3" fill="#ffb631"/><path d="M22 36v5m20-5v5m-15 2q5 7 10 0" fill="none"/></g></svg>\n',
    );
  } finally {
    await browser.close();
  }
}
run();
