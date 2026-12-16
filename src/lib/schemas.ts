import { z as plainZod } from 'zod';

/**
 * The single definition of every collection schema, parameterised over the zod instance and
 * the two context-dependent field kinds:
 *
 *   - the runtime, editor and content scripts pass plain zod with `image` and `ref` as
 *     strings, since frontmatter in D1 stores portraits as relative paths and references as
 *     bare slugs. (The factory shape predates content leaving the repo, when Astro's content
 *     collections passed their own `z`, `image()` and `reference()`.)
 *
 * The refine rules travel with the schema, so they hold everywhere content is written.
 */

export const CERTAINTY_VALUES = ['verified', 'reported', 'unproved'] as const;
export const KINSHIP_VALUES = ['spine', 'collateral', 'living'] as const;
export const THING_KINDS = ['object', 'institution', 'event', 'document', 'idea'] as const;
export const SOURCE_KINDS = ['primary', 'newspaper', 'family-papers', 'published', 'record', 'web'] as const;
export const COLLECTIONS = ['people', 'things', 'places', 'sources'] as const;
export type CollectionName = (typeof COLLECTIONS)[number];

interface SchemaContext {
  /** zod v4 instance — astro:content's re-export or plain zod. Typed loosely on purpose:
   * mixing schema graphs from two zod instances is the failure mode this factory avoids. */
  z: any;
  /** Image field schema; runtime passes () => z.string() (relative asset path). */
  image: () => any;
  /** Reference field schema; runtime passes () => z.string() (bare slug). */
  ref: (collection: string) => any;
}

export function makeSchemas({ z, image, ref }: SchemaContext) {
  /**
   * CERTAINTY is the spine of this site's honesty, not decoration.
   *
   *   verified — checked against the source text itself
   *   reported — in a secondary source or the family's own papers, not independently confirmed
   *   unproved — the record does not establish it; the entry must say what would settle it
   *
   * Every person carries the certainty of their *placement in the pedigree*, which is a
   * different question from whether their life is well documented.
   */
  const certainty = z.enum(CERTAINTY_VALUES);

  /**
   * How a person sits relative to Duncan, for whom this record was assembled.
   *
   *   spine      — a direct ancestor, in the line of descent
   *   collateral — kin off the line: brothers, cousins, branches that stop
   *   living     — name and relationship only, no biography
   */
  const kinship = z.enum(KINSHIP_VALUES);

  const people = z
    .object({
      name: z.string(),
      /** Disambiguating tag. Four Edmunds and three Marys share this pedigree. */
      qualifier: z.string().optional(),
      /** As it should read in a pedigree node. Kept short — the tree sets it small. */
      shortName: z.string().optional(),
      /** Human-readable life span, e.g. "1798–1871" or "dates unrecorded". */
      dates: z.string(),
      born: z.number().optional(),
      died: z.number().optional(),
      trade: z.string().optional(),
      place: z.string().optional(),
      kinship,
      /** Generation depth from Duncan: 0 = Duncan, 1 = his father, and so on. */
      generation: z.number(),
      father: ref('people').optional(),
      mother: ref('people').optional(),
      spouses: z.array(ref('people')).default([]),
      /** Certainty of this person's PLACEMENT in the pedigree, not of their biography. */
      placement: certainty.default('verified'),
      /** Why the placement is doubted. Required when placement is not 'verified'. */
      placementNote: z.string().optional(),
      portrait: image().optional(),
      portraitCaption: z.string().optional(),
      portraitSource: ref('sources').optional(),
      /** Slug of the bespoke component rendered after the hook. */
      widget: z.string().optional(),
      /** One line for the tree node and for link previews. Under ~50 characters. */
      summary: z.string(),
      /** Order among siblings, eldest first. */
      birthOrder: z.number().default(0),
    })
    .refine((p: any) => p.placement === 'verified' || !!p.placementNote, {
      message: 'placementNote is required when placement is not "verified"',
      path: ['placementNote'],
    })
    .refine((p: any) => p.kinship !== 'living' || !p.portrait, {
      message: 'Living people carry no portrait.',
      path: ['portrait'],
    });

  /**
   * THINGS — objects, institutions and events that carry their own history: the crest, the
   * signet, Brancaster Hall, the Earl of Wemyss, the 1912 letter, the Reeve tetrahedron.
   * They get biographies on exactly the same terms as people.
   */
  const things = z.object({
    name: z.string(),
    kind: z.enum(THING_KINDS),
    dates: z.string().optional(),
    summary: z.string(),
    image: image().optional(),
    imageCaption: z.string().optional(),
    /** People this thing belongs to or turns on. */
    people: z.array(ref('people')).default([]),
  });

  const places = z.object({
    name: z.string(),
    county: z.string().default('Norfolk'),
    summary: z.string(),
    /** Decimal degrees, for the map. Omit where the location is not pinned. */
    lat: z.number().optional(),
    lon: z.number().optional(),
    image: image().optional(),
    imageCaption: z.string().optional(),
  });

  /**
   * SOURCES are first-class pages, because the citation UI needs somewhere to land on the
   * second tap. A tooltip shows `short`; the page shows everything, including the scan.
   */
  const sources = z.object({
    /** Full citation, as it would appear in a footnote. */
    title: z.string(),
    /** What the tooltip shows. One line, under ~120 characters. */
    short: z.string(),
    kind: z.enum(SOURCE_KINDS),
    date: z.string().optional(),
    /** External URL, where the source is online. */
    url: z.string().url().optional(),
    /** Path under /sources/ to a scan in the R2 media bucket (src/lib/media.ts). */
    scan: z.string().optional(),
    /**
     * Whether this source has been checked against the original text, or is being taken
     * on trust. Drives the "reported" wording in tooltips.
     */
    checked: z.boolean().default(false),
  });

  return { people, things, places, sources };
}

/** Runtime/editor/script instances: references are bare slugs, images are relative paths. */
export const runtimeSchemas = makeSchemas({
  z: plainZod,
  image: () => plainZod.string(),
  ref: () => plainZod.string(),
});

/** Parse frontmatter for a collection; throws ZodError on failure. */
export function validateFrontmatter(collection: CollectionName, frontmatter: unknown) {
  return runtimeSchemas[collection].parse(frontmatter);
}
