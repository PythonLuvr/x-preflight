import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

// Icon set (16/32/48/128 PNG for the extension)
const iconSvg = await readFile(join(root, 'public', 'icons', 'source.svg'));
const sizes = [16, 32, 48, 128];
for (const s of sizes) {
  const out = join(root, 'public', 'icons', `icon-${s}.png`);
  await sharp(iconSvg).resize(s, s).png().toFile(out);
  console.log(`wrote ${out}`);
}

// Social preview banner (1280x640 PNG for GitHub repo Social preview setting)
const bannerSvg = await readFile(join(root, 'public', 'social-preview.svg'));
const bannerOut = join(root, 'public', 'social-preview.png');
await sharp(bannerSvg).resize(1280, 640).png().toFile(bannerOut);
console.log(`wrote ${bannerOut}`);
