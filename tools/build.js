// The static directory is the source of truth. No bundling or network required.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
for (const dest of ['dist/panchito-pot', 'adapters/android/app/src/main/assets']) {
  const out = path.join(root, dest);
  fs.mkdirSync(out, { recursive: true });
  fs.cpSync(path.join(root, 'game'), out, { recursive: true });
  console.log('Built ' + dest);
}
