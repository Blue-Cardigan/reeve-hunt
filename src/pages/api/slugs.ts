import type { APIRoute } from 'astro';
import { DB } from '../../lib/bindings';
import { getSlugLabels } from '../../lib/content';

/** Slug + label lists per collection, for the editor's pickers. Auth enforced in middleware. */
export const GET: APIRoute = async () => {
  const lists = await getSlugLabels(DB);
  return new Response(JSON.stringify(lists), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};
