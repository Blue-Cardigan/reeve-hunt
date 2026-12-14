import { env } from 'cloudflare:workers';

/**
 * Adapter v14 removed Astro.locals.runtime.env; bindings come from the cloudflare:workers
 * module instead. Centralised here so pages import { DB } rather than each casting env.
 */
const bindings = env as unknown as Env;

export const DB: D1Database = bindings.DB;
export const ASSETS: Fetcher = bindings.ASSETS;
