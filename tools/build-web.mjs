import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const dist = resolve(fileURLToPath(root), 'dist');
const manifest = JSON.parse(await readFile(new URL('manifest.webmanifest', root), 'utf8'));
const files = [
    'index.html', 'sw.js', 'manifest.webmanifest', 'assets/game.css', 'assets/game.js',
    'assets/pwa.js', 'assets/icons/graver-180.png',
    ...manifest.icons.map(icon => icon.src.replace(/^\.\//, '')),
];

for (const file of new Set(files)) {
    const target = resolve(dist, file);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(new URL(file, root), target);
}
console.log('Bundle web GRAVER creato in ' + dist);
