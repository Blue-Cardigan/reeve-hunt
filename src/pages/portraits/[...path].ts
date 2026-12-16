import type { APIRoute } from 'astro';
import { MEDIA } from '../../lib/bindings';
import { serveMedia } from '../../lib/media';

/**
 * Family photographs live in R2 (src/lib/media.ts). The middleware answers /portraits/… files
 * before routing, but it only runs for paths that match a route: without this one, Astro sends
 * unmatched /portraits/ paths straight to the prerendered 404 asset and R2 is never asked.
 * /sources/… needs no equivalent because sources/[...slug].astro already matches it.
 */
export const prerender = false;

export const ALL: APIRoute = ({ request }) => serveMedia(request, MEDIA);
