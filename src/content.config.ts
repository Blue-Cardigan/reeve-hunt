import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * CERTAINTY is the spine of this site's honesty, not decoration.
 *
 *   verified — checked against the source text itself
 *   reported — in a secondary source or the family's own papers, not independently confirmed
 *   unproved — the record does not establish it; the entry must say what would settle it
 *
 * See STYLE-GUIDE.md §4. Every person carries the certainty of their *placement in the
 * pedigree*, which is a different question from whether their life is well documented.
 */
const certainty = z.enum(['verified', 'reported', 'unproved']);

/**
 * How a person sits relative to Duncan, for whom this record was assembled.
 *
 *   spine      — a direct ancestor, in the line of descent
 *   collateral — kin off the line: brothers, cousins, branches that stop
 *   living     — name and relationship only, no biography (STYLE-GUIDE.md §8)
 */
const kinship = z.enum(['spine', 'collateral', 'living']);

const people = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/people' }),
  schema: ({ image }) =>
    z.object({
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
      father: reference('people').optional(),
      mother: reference('people').optional(),
      spouses: z.array(reference('people')).default([]),
      /** Certainty of this person's PLACEMENT in the pedigree, not of their biography. */
      placement: certainty.default('verified'),
      /** Why the placement is doubted. Required when placement is not 'verified'. */
      placementNote: z.string().optional(),
      portrait: image().optional(),
      portraitCaption: z.string().optional(),
      portraitSource: reference('sources').optional(),
      /** Slug of the bespoke component rendered after the hook. STYLE-GUIDE.md §10. */
      widget: z.string().optional(),
      /** One line for the tree node and for link previews. Under ~50 characters. */
      summary: z.string(),
      /** Order among siblings, eldest first. */
      birthOrder: z.number().default(0),
    })
      .refine((p) => p.placement === 'verified' || !!p.placementNote, {
        message: 'placementNote is required when placement is not "verified"',
        path: ['placementNote'],
      })
      .refine((p) => p.kinship !== 'living' || !p.portrait, {
        message: 'Living people carry no portrait. See STYLE-GUIDE.md §8.',
        path: ['portrait'],
      }),
});

/**
 * THINGS — objects, institutions and events that carry their own history: the crest, the
 * signet, Brancaster Hall, the Earl of Wemyss, the 1912 letter, the Reeve tetrahedron.
 * They get biographies on exactly the same terms as people.
 */
const things = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/things' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      kind: z.enum(['object', 'institution', 'event', 'document', 'idea']),
      dates: z.string().optional(),
      summary: z.string(),
      image: image().optional(),
      imageCaption: z.string().optional(),
      /** People this thing belongs to or turns on. */
      people: z.array(reference('people')).default([]),
    }),
});

const places = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/places' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      county: z.string().default('Norfolk'),
      summary: z.string(),
      /** Decimal degrees, for the map. Omit where the location is not pinned. */
      lat: z.number().optional(),
      lon: z.number().optional(),
      image: image().optional(),
      imageCaption: z.string().optional(),
    }),
});

/**
 * SOURCES are first-class pages, because the citation UI needs somewhere to land on the
 * second tap. A tooltip shows `short`; the page shows everything, including the scan.
 */
const sources = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/sources' }),
  schema: z.object({
    /** Full citation, as it would appear in a footnote. */
    title: z.string(),
    /** What the tooltip shows. One line, under ~120 characters. */
    short: z.string(),
    kind: z.enum(['primary', 'newspaper', 'family-papers', 'published', 'record', 'web']),
    date: z.string().optional(),
    /** External URL, where the source is online. */
    url: z.string().url().optional(),
    /** Path under /sources/ to a scan held in this repo. */
    scan: z.string().optional(),
    /**
     * Whether this source has been checked against the original text, or is being taken
     * on trust. Drives the "reported" wording in tooltips.
     */
    checked: z.boolean().default(false),
  }),
});

export const collections = { people, things, places, sources };
