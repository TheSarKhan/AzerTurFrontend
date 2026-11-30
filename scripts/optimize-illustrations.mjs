// Converts the transparent PNG masters into WebP at the display sizes the apps need.
// usage: node scripts/optimize-illustrations.mjs <folder with PNG masters>
import { readdirSync, mkdirSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';
import sharp from 'sharp';

const src = process.argv[2];
if (!src) throw new Error('Pass the folder that contains the PNG masters');
const out = new URL('../packages/ui/src/assets/illustrations/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });

// longest side in px; the apps never show these larger than 2x of their layout box
const width = (name) => (name.startsWith('hero-') || name.startsWith('campaign-') ? 1400 : name.startsWith('category-') ? 320 : 640);

for (const file of readdirSync(src).filter((f) => f.endsWith('.png'))) {
  const name = basename(file, '.png');
  const target = join(out, `${name}.webp`);
  await sharp(join(src, file)).resize({ width: width(name), withoutEnlargement: true }).webp({ quality: 82, alphaQuality: 90, effort: 5 }).toFile(target);
  console.log(name.padEnd(24), `${(statSync(join(src, file)).size / 1024).toFixed(0)} KB -> ${(statSync(target).size / 1024).toFixed(0)} KB`);
}
