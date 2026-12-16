const { cpSync, copyFileSync, mkdirSync, readFileSync, existsSync, statSync } = require('node:fs');
const { join, resolve, relative, isAbsolute } = require('node:path');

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

for (const page of ['index.html', 'admin.html']) {
  const html = readFileSync(join(destination, page), 'utf8');
  for (const [, tag, reference] of html.matchAll(/<(script|link|a)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi)) {
    if (tag.toLowerCase() === 'a') {
      if (reference.startsWith('/') && !['/', '/admin'].includes(reference)) {
        throw new Error(`${page}: unsupported app navigation URL ${reference}. Use / or /admin.`);
      }
      continue;
    }
    const url = new URL(reference, 'http://localhost');
    const file = resolve(destination, `.${decodeURIComponent(url.pathname)}`);
    const assetPath = relative(join(destination, 'assets'), file);
    if (!reference.startsWith('/assets/') || !url.pathname.startsWith('/assets/') ||
        assetPath.startsWith('..') || isAbsolute(assetPath) || !existsSync(file) || !statSync(file).isFile()) {
      throw new Error(`${page}: missing or invalid asset URL ${reference}. NestJS serves packaged files at /assets/.`);
    }
  }
}
