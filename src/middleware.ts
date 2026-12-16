import { DB, MEDIA } from './lib/bindings';
import { MEDIA_PATH, serveMedia } from './lib/media';
import { defineMiddleware } from 'astro:middleware';
import { getSessionUser, SESSION_COOKIE } from './lib/auth';

/**
 * Auth resolution, route protection and cache policy. Astro middleware has no config
 * matcher, so path logic lives here. It never runs for prerendered pages (about, 404) —
 * correct: they carry nothing user-specific.
 */

const PROTECTED = /^\/(drafts|edit|new|admin|account|api\/(preview|slugs))(\/|$)/;

export const onRequest = defineMiddleware(async (context, next) => {
  const { url, cookies, locals } = context;
  const db = DB;

  // Scans and photographs come from R2. Answered before the session lookup: they are public
  // and carry nothing user-specific.
  if (MEDIA_PATH.test(url.pathname)) return serveMedia(context.request, MEDIA);

  // Anonymous traffic pays no D1 cost: the session lookup happens only when a cookie exists.
  const token = cookies.get(SESSION_COOKIE)?.value;
  if (db && token) {
    const user = await getSessionUser(db, token);
    if (user) locals.user = user;
  }

  const path = url.pathname;

  if (PROTECTED.test(path) && !locals.user) {
    if (path.startsWith('/api/')) {
      return new Response(JSON.stringify({ error: 'unauthenticated' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const next_ = path.startsWith('/') && !path.startsWith('//') ? path : '/drafts';
    return context.redirect(`/login?next=${encodeURIComponent(next_)}`, 303);
  }

  // A provisioned account signs in with a temporary password and can do nothing else until
  // it has been replaced.
  if (
    locals.user?.mustChangePassword &&
    !['/account/password', '/logout'].includes(path) &&
    !path.startsWith('/api/')
  ) {
    return context.redirect('/account/password', 303);
  }

  if (path.startsWith('/admin') && locals.user && !locals.user.isAdmin) {
    return new Response('Forbidden', { status: 403 });
  }

  const response = await next();

  // Promote-is-instant depends on nothing caching server-rendered HTML. Static assets keep
  // their own regime via public/_headers.
  if (response.headers.get('Content-Type')?.includes('text/html')) {
    response.headers.set('Cache-Control', 'no-store');
  }
  return response;
});
