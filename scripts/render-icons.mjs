import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const svg = await readFile(join(root, 'public', 'icons', 'source.svg'));

const sizes = [16, 32, 48, 128];
for (const s of sizes) {
  const out = join(root, 'public', 'icons', `icon-${s}.png`);
  await sharp(svg).resize(s, s).png().toFile(out);
  console.log(`wrote ${out}`);
}
