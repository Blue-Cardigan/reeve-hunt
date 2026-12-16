import { env } from 'cloudflare:workers';

/**
 * Adapter v14 removed Astro.locals.runtime.env; bindings come from the cloudflare:workers
 * module instead. Centralised here so pages import { DB } rather than each casting env.
 */
const bindings = env as unknown as Env & Partial<Record<keyof MailSettings, string>>;

export const DB: D1Database = bindings.DB;
export const ASSETS: Fetcher = bindings.ASSETS;
/** Record scans, PDFs and photographs (src/lib/media.ts). */
export const MEDIA: R2Bucket | undefined = (bindings as any).MEDIA;

/**
 * Access-request notifications. All three are secrets (`wrangler secret put …` in
 * production, .dev.vars locally) so neither the API key nor the keeper's address ever
 * lands in this public repository. Any of them missing means requests are still stored and
 * shown in /admin; only the email is skipped.
 */
export interface MailSettings {
  RESEND_API_KEY: string;
  ACCESS_REQUEST_TO: string;
  ACCESS_REQUEST_FROM: string;
}

export const MAIL: Partial<MailSettings> = {
  RESEND_API_KEY: bindings.RESEND_API_KEY,
  ACCESS_REQUEST_TO: bindings.ACCESS_REQUEST_TO,
  ACCESS_REQUEST_FROM: bindings.ACCESS_REQUEST_FROM,
};
