import { waitUntil } from 'cloudflare:workers';

/**
 * Record scans, PDFs and photographs live in the R2 bucket bound as MEDIA, not in this
 * repository. Code and content are kept apart the way Wikipedia keeps MediaWiki apart from
 * its article database and Commons: the repo holds the software, D1 holds the text, R2 holds
 * the files.
 *
 * The public URLs did not change when the files moved. `/sources/dodman/bap-ann.jpg` is the
 * R2 object `sources/dodman/bap-ann.jpg`, and `/portraits/x.jpg` is `portraits/x.jpg`, so
 * nothing in the D1 content had to be rewritten and old links keep working. Only these two
 * prefixes are served; anything else in the bucket stays private.
 *
 * Add a file with `npm run media:put -- <local file> <key>` (see scripts/media-put.mjs).
 */

/** A file path under /sources/ or /portraits/, as opposed to a source page like /sources/raven-annals. */
export const MEDIA_PATH = /^\/(sources|portraits)\/[^?#]+\.[a-z0-9]{2,5}$/i;

const ONE_DAY = 86400;

export async function serveMedia(request: Request, bucket: R2Bucket | undefined): Promise<Response> {
  if (!bucket) return new Response('Media storage is not configured', { status: 503 });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  }

  const url = new URL(request.url);
  let key: string;
  try {
    key = decodeURIComponent(url.pathname.slice(1));
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  if (key.includes('..')) return new Response('Not found', { status: 404 });

  // Whole-file GETs go through the edge cache, so a popular scan is read from R2 once a day
  // per location rather than on every view. Range and conditional requests go straight to R2.
  const cacheable =
    request.method === 'GET' &&
    !['Range', 'If-None-Match', 'If-Modified-Since'].some((h) => request.headers.has(h));
  const cache = (globalThis as any).caches?.default as Cache | undefined;
  const cacheKey = new Request(url.toString(), { method: 'GET' });
  if (cacheable && cache) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }

  const object = await bucket.get(key, {
    onlyIf: request.headers,
    range: request.headers,
  });
  if (!object) return new Response('Not found', { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('ETag', object.httpEtag);
  headers.set('Cache-Control', `public, max-age=${ONE_DAY}`);
  headers.set('Accept-Ranges', 'bytes');

  // onlyIf failed: R2 returns the metadata without a body.
  if (!('body' in object) || !object.body) {
    return new Response(null, { status: 304, headers });
  }

  if (request.method === 'HEAD') {
    headers.set('Content-Length', String(object.size));
    return new Response(null, { headers });
  }

  const range = (object as R2ObjectBody).range as { offset?: number; length?: number } | undefined;
  if (request.headers.has('Range') && range) {
    const offset = range.offset ?? 0;
    const length = range.length ?? object.size - offset;
    headers.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${object.size}`);
    headers.set('Content-Length', String(length));
    return new Response(object.body, { status: 206, headers });
  }

  headers.set('Content-Length', String(object.size));
  const response = new Response(object.body, { headers });
  if (cacheable && cache) {
    waitUntil(cache.put(cacheKey, response.clone()));
  }
  return response;
}
