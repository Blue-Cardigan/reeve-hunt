/**
 * Small copies of every person's masthead portrait, for the tree's hover cards.
 *
 * The portraits themselves are full-resolution scans (up to 4 MB) served as-is, because the
 * Cloudflare image service is 'passthrough'. A hover card wants a 112px face, so this writes
 * a 240px-wide JPEG for each one to src/assets/thumbs/thumb-<name>.jpg, where
 * src/lib/assets.ts picks it up. Run it after adding or replacing a portrait:
 *
 *   node scripts/portrait-thumbs.mjs
 *
 * A portrait with no thumbnail still works: the card falls back to the full image.
 */
import { readdir, mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const SRC = 'src/assets/people';
const OUT = 'src/assets/thumbs';
await mkdir(OUT, { recursive: true });

for (const name of await readdir(SRC)) {
  if (!/\.(jpe?g|png|webp)$/i.test(name)) continue;
  const out = `${OUT}/thumb-${name.replace(/\.\w+$/, '.jpg')}`;
  // .rotate() with no argument applies the EXIF orientation, so a phone photo stored on its
  // side comes out upright and carries no orientation flag for a browser to misread.
  await sharp(`${SRC}/${name}`).rotate().resize({ width: 240 }).jpeg({ quality: 78, mozjpeg: true }).toFile(out);
  console.log(out);
}
