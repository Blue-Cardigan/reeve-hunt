/**
 * Frontmatter stores images as relative paths (e.g. ../../assets/people/peter-reeve.jpg),
 * which round-trip cleanly through the D1 ⇄ markdown export loop. The eager glob runs at
 * build time, so every asset under src/assets is emitted with a hashed URL and its
 * dimensions are available to the server bundle; runtime pages resolve by basename.
 *
 * A path naming a file that does not exist degrades to "no image + logged warning",
 * never a 500.
 */
const mods = import.meta.glob<ImageMetadata>('/src/assets/**/*.{jpg,jpeg,png,webp,avif}', {
  eager: true,
  import: 'default',
});

const byBasename = new Map(Object.entries(mods).map(([p, m]) => [p.split('/').pop()!, m]));

export function resolveAsset(fmPath?: string): ImageMetadata | undefined {
  if (!fmPath) return undefined;
  const meta = byBasename.get(fmPath.split('/').pop()!);
  if (!meta) console.warn(`[assets] no built asset for "${fmPath}"`);
  return meta;
}

/**
 * The small copy of a portrait made by scripts/portrait-thumbs.mjs, for the tree's hover
 * cards. Falls back to the full image if the thumbnail has not been generated yet, so a new
 * portrait shows up straight away, just heavier.
 */
export function resolveThumb(fmPath?: string): ImageMetadata | undefined {
  if (!fmPath) return undefined;
  const base = fmPath.split('/').pop()!.replace(/\.\w+$/, '.jpg');
  return byBasename.get(`thumb-${base}`) ?? resolveAsset(fmPath);
}
