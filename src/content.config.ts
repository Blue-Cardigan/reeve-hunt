import { defineCollection, reference, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { makeSchemas } from './lib/schemas';

/**
 * The collections are the git-snapshot path only: build-time data for the prerendered pages
 * and schema validation of the markdown files that `npm run content:export` writes back from
 * D1. The runtime source of truth is the D1 `content` table (src/lib/content.ts), validated
 * by the same factory. Field definitions and the editorial doc comments live in
 * src/lib/schemas.ts — the one place the schemas are defined.
 */

const people = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/people' }),
  schema: ({ image }) => makeSchemas({ z, image, ref: reference }).people,
});

const things = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/things' }),
  schema: ({ image }) => makeSchemas({ z, image, ref: reference }).things,
});

const places = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/places' }),
  schema: ({ image }) => makeSchemas({ z, image, ref: reference }).places,
});

const sources = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/sources' }),
  schema: ({ image }) => makeSchemas({ z, image, ref: reference }).sources,
});

export const collections = { people, things, places, sources };
