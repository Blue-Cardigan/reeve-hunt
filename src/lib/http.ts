import type { AstroGlobal } from 'astro';
import { ASSETS } from './bindings';

/** Serve the prerendered 404 page with a real 404 status, via the assets binding. */
export async function notFound(Astro: AstroGlobal): Promise<Response> {
  const res = await ASSETS.fetch(new URL('/404', Astro.url));
  return new Response(res.body, { status: 404, headers: res.headers });
}
