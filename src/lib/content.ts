import { validateFrontmatter, type CollectionName } from './schemas';

/**
 * Data access for the D1 `content` table — the runtime source of truth. Every function
 * takes the D1 binding explicitly (import { DB } from './bindings') so pages, API routes
 * and scripts can hand in their own.
 */

export interface ContentRow<T = Record<string, any>> {
  collection: CollectionName;
  slug: string;
  data: T;
  body: string;
  updatedAt: string;
  updatedBy: string | null;
}

interface RawRow {
  collection: CollectionName;
  slug: string;
  frontmatter: string;
  body: string;
  updated_at: string;
  updated_by: string | null;
}

function inflate(row: RawRow): ContentRow {
  return {
    collection: row.collection,
    slug: row.slug,
    data: validateFrontmatter(row.collection, JSON.parse(row.frontmatter)),
    body: row.body,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}

export async function getEntry(
  db: D1Database,
  collection: CollectionName,
  slug: string
): Promise<ContentRow | null> {
  const row = await db
    .prepare('SELECT * FROM content WHERE collection = ? AND slug = ?')
    .bind(collection, slug)
    .first<RawRow>();
  return row ? inflate(row) : null;
}

export async function getAll(db: D1Database, collection: CollectionName): Promise<ContentRow[]> {
  const { results } = await db
    .prepare('SELECT * FROM content WHERE collection = ? ORDER BY slug')
    .bind(collection)
    .all<RawRow>();
  return results.map(inflate);
}

/** slug → url, for resolving [[wiki-links]]. Sources are cited, not wiki-linked. */
export async function getSlugIndex(db: D1Database): Promise<Map<string, string>> {
  const { results } = await db
    .prepare("SELECT collection, slug FROM content WHERE collection IN ('people','things','places')")
    .all<{ collection: string; slug: string }>();
  return new Map(results.map((r) => [r.slug, `/${r.collection}/${r.slug}`]));
}

export async function getSourceSlugs(db: D1Database): Promise<Set<string>> {
  const { results } = await db
    .prepare("SELECT slug FROM content WHERE collection = 'sources'")
    .all<{ slug: string }>();
  return new Set(results.map((r) => r.slug));
}

export interface SourceTip {
  t: string;
  s: string;
  k: string;
  c: boolean;
}

/** The full citation-tooltip register, shaped for Base.astro's #cite-data JSON blob. */
export async function getSourceTips(db: D1Database): Promise<Record<string, SourceTip>> {
  const { results } = await db
    .prepare("SELECT slug, frontmatter FROM content WHERE collection = 'sources'")
    .all<{ slug: string; frontmatter: string }>();
  return Object.fromEntries(
    results.map((r) => {
      const d = JSON.parse(r.frontmatter);
      return [r.slug, { t: d.title, s: d.short, k: d.kind, c: d.checked ?? false }];
    })
  );
}

export interface SlugLabel {
  slug: string;
  label: string;
}

/**
 * slug + display label per collection, for reference <select>s and the editor's wiki-link
 * and citation pickers. Sources label with `short`, everything else with `name`.
 */
export async function getSlugLabels(db: D1Database): Promise<Record<CollectionName, SlugLabel[]>> {
  const { results } = await db
    .prepare(
      `SELECT collection, slug,
              COALESCE(json_extract(frontmatter, '$.name'), json_extract(frontmatter, '$.short')) AS label
       FROM content ORDER BY collection, label`
    )
    .all<{ collection: CollectionName; slug: string; label: string }>();
  const out: Record<string, SlugLabel[]> = { people: [], things: [], places: [], sources: [] };
  for (const r of results) out[r.collection].push({ slug: r.slug, label: r.label ?? r.slug });
  return out as Record<CollectionName, SlugLabel[]>;
}

export async function getCounts(db: D1Database): Promise<Record<string, number>> {
  const { results } = await db
    .prepare('SELECT collection, COUNT(*) AS n FROM content GROUP BY collection')
    .all<{ collection: string; n: number }>();
  return Object.fromEntries(results.map((r) => [r.collection, r.n]));
}

export interface Backlink {
  collection: CollectionName;
  slug: string;
  label: string;
}

/**
 * Pages that point at this one: a [[slug]] or [[slug|text]] cross-reference, or, for a source,
 * a [^slug] citation. The left column lists them as related pages, the way an encyclopaedia's
 * "what links here" does. One LIKE query; the regex afterwards drops near-misses such as
 * [[slug-other]].
 */
export async function getBacklinks(
  db: D1Database,
  target: { collection: CollectionName; slug: string }
): Promise<Backlink[]> {
  const { slug } = target;
  const isSource = target.collection === 'sources';
  const { results } = await db
    .prepare(
      `SELECT collection, slug, frontmatter, body FROM content
       WHERE collection != 'sources' AND NOT (collection = ? AND slug = ?) AND body LIKE ?
       ORDER BY collection, slug`
    )
    .bind(target.collection, slug, isSource ? `%[^${slug}]%` : `%[[${slug}%`)
    .all<{ collection: CollectionName; slug: string; frontmatter: string; body: string }>();

  const esc = slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exact = isSource ? null : new RegExp(`\\[\\[\\s*${esc}\\s*(\\||\\]\\])`);
  const out: Backlink[] = [];
  for (const r of results) {
    if (exact && !exact.test(r.body)) continue;
    const fm = JSON.parse(r.frontmatter);
    out.push({ collection: r.collection, slug: r.slug, label: fm.name ? (fm.qualifier ? `${fm.name}, ${fm.qualifier}` : fm.name) : (fm.title ?? r.slug) });
  }
  return out;
}
