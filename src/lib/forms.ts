import type { CollectionName } from './schemas';

/**
 * FormData → frontmatter object. Form inputs are named fm_<field>; empty strings mean "no
 * value" and the key is omitted, numbers that fail to parse are left as strings so the Zod
 * error names the field honestly, and checkbox groups arrive via getAll.
 *
 * The field lists mirror src/lib/schemas.ts; the editor form partials are hand-written
 * against the same lists, so a schema change surfaces here and there together.
 */

type FieldKind = 'text' | 'number' | 'bool' | 'multi';

export const FIELDS: Record<CollectionName, Record<string, FieldKind>> = {
  people: {
    name: 'text',
    qualifier: 'text',
    shortName: 'text',
    dates: 'text',
    born: 'number',
    died: 'number',
    trade: 'text',
    place: 'text',
    kinship: 'text',
    generation: 'number',
    father: 'text',
    mother: 'text',
    spouses: 'multi',
    placement: 'text',
    placementNote: 'text',
    portrait: 'text',
    portraitCaption: 'text',
    portraitSource: 'text',
    widget: 'text',
    summary: 'text',
    birthOrder: 'number',
  },
  things: {
    name: 'text',
    kind: 'text',
    dates: 'text',
    summary: 'text',
    image: 'text',
    imageCaption: 'text',
    people: 'multi',
  },
  places: {
    name: 'text',
    county: 'text',
    summary: 'text',
    lat: 'number',
    lon: 'number',
    image: 'text',
    imageCaption: 'text',
  },
  sources: {
    title: 'text',
    short: 'text',
    kind: 'text',
    date: 'text',
    url: 'text',
    scan: 'text',
    checked: 'bool',
  },
};

export function formToFrontmatter(collection: CollectionName, form: FormData): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [field, kind] of Object.entries(FIELDS[collection])) {
    const key = `fm_${field}`;
    if (kind === 'multi') {
      const values = form.getAll(key).map(String).filter(Boolean);
      out[field] = values;
    } else if (kind === 'bool') {
      out[field] = form.has(key);
    } else {
      const raw = String(form.get(key) ?? '').trim();
      if (raw === '') continue;
      if (kind === 'number') {
        const n = Number(raw);
        out[field] = Number.isNaN(n) ? raw : n;
      } else {
        out[field] = raw;
      }
    }
  }
  return out;
}

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
