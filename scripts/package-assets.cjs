const { cpSync, copyFileSync, mkdirSync } = require('node:fs');
const { join, resolve } = require('node:path');

const root = resolve(__dirname, '..');
const destination = join(root, 'dist', 'public');
cpSync(join(root, 'public'), destination, { recursive: true });
const vendor = join(destination, 'assets', 'vendor');
mkdirSync(vendor, { recursive: true });
for (const file of ['leaflet.js', 'leaflet.css']) {
  copyFileSync(join(root, 'node_modules', 'leaflet', 'dist', file), join(vendor, file));
}
cpSync(join(root, 'node_modules', 'leaflet', 'dist', 'images'), join(vendor, 'images'), { recursive: true });
copyFileSync(join(root, 'node_modules', 'leaflet', 'LICENSE'), join(vendor, 'leaflet-LICENSE.txt'));
for (const [font, weight] of [['bangers', 400], ['fredoka', 400], ['fredoka', 600]]) {
  const file = `${font}-latin-${weight}-normal.woff2`;
  copyFileSync(join(root, 'node_modules', '@fontsource', font, 'files', file), join(vendor, file));
  copyFileSync(join(root, 'node_modules', '@fontsource', font, 'LICENSE'), join(vendor, `${font}-LICENSE.txt`));
}
