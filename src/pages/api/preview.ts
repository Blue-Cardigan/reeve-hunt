import type { APIRoute } from 'astro';
import { DB } from '../../lib/bindings';
import { renderEntry } from '../../lib/render';
import { runtimeSchemas, COLLECTIONS, type CollectionName } from '../../lib/schemas';

/**
 * Live preview for the editor: the same pipeline the public pages use, without validation
 * gating — work in progress must render. Schema issues ride along for the warning list.
 */
export const POST: APIRoute = async ({ request }) => {
  let payload: { collection: CollectionName; slug: string; frontmatter: unknown; body: string };
  try {
    payload = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'bad json' }), { status: 400 });
  }
  if (!COLLECTIONS.includes(payload.collection) || typeof payload.body !== 'string') {
    return new Response(JSON.stringify({ error: 'bad payload' }), { status: 400 });
  }

  const parsed = runtimeSchemas[payload.collection].safeParse(payload.frontmatter);
  const issues = parsed.success
    ? []
    : parsed.error.issues.map((i: any) => `${i.path.join('.') || '(entry)'}: ${i.message}`);

  const { html } = await renderEntry(
    DB,
    payload.collection,
    payload.slug || 'preview',
    { frontmatter: parsed.success ? parsed.data : payload.frontmatter, body: payload.body },
    { validate: false }
  );

  return new Response(JSON.stringify({ html, issues }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
};
