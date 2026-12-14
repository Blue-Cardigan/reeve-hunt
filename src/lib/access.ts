import { MAIL } from './bindings';

/**
 * Request-edit-access: validation, spam defences and the notification email.
 *
 * Spam protection is layered and needs no third-party widget:
 *  - a honeypot field (`website`) hidden from people; anything filled in it is a bot;
 *  - a time trap: the form carries its render time, and a submission faster than a person
 *    could type, or from a page left open for days, is refused;
 *  - a rate limit of a few requests per client IP per hour, counted in D1 against a hash
 *    of the IP (the address itself is never stored);
 *  - one pending request per email address, so a resubmit does not re-send the email;
 *  - length caps, and a refusal of messages that are mostly links.
 * Astro's checkOrigin (astro.config.mjs) already rejects cross-site form posts.
 */

export const LIMITS = { name: 120, email: 254, relation: 300, message: 2000 } as const;
const MIN_FILL_MS = 3_000;
const MAX_FORM_AGE_MS = 24 * 60 * 60 * 1000;
const PER_IP_PER_HOUR = 3;

export interface AccessRequestInput {
  name: string;
  email: string;
  relation: string;
  message: string;
}

export type ParseResult =
  | { kind: 'ok'; value: AccessRequestInput }
  | { kind: 'invalid'; error: string; value: AccessRequestInput }
  /** Bot-shaped: answer as if it succeeded, store nothing, send nothing. */
  | { kind: 'silent' };

export function parseAccessRequest(form: FormData, now = Date.now()): ParseResult {
  const get = (k: string) => String(form.get(k) ?? '').trim();
  const value: AccessRequestInput = {
    name: get('name'),
    email: get('email'),
    relation: get('relation'),
    message: get('message'),
  };

  if (get('website') !== '') return { kind: 'silent' };
  const renderedAt = Number(get('t'));
  if (!Number.isFinite(renderedAt) || now - renderedAt < MIN_FILL_MS) return { kind: 'silent' };
  if (now - renderedAt > MAX_FORM_AGE_MS) {
    return { kind: 'invalid', error: 'This form was open a long time. Please send it again.', value };
  }

  if (!value.name) return { kind: 'invalid', error: 'Please give your name.', value };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.email)) {
    return { kind: 'invalid', error: 'That does not look like an email address.', value };
  }
  if (!value.relation) {
    return { kind: 'invalid', error: 'Please say how you are connected to the family.', value };
  }
  for (const [k, max] of Object.entries(LIMITS)) {
    if (value[k as keyof AccessRequestInput].length > max) {
      return { kind: 'invalid', error: `The ${k} field is too long (${max} characters at most).`, value };
    }
  }
  const links = (value.message + ' ' + value.relation).match(/https?:\/\//gi)?.length ?? 0;
  if (links > 2) return { kind: 'silent' };

  return { kind: 'ok', value };
}

export async function hashIp(ip: string | null): Promise<string | null> {
  if (!ip) return null;
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`access:${ip}`));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function isRateLimited(db: D1Database, ipHash: string | null): Promise<boolean> {
  if (!ipHash) return false;
  const row = await db
    .prepare(
      "SELECT COUNT(*) AS n FROM access_requests WHERE ip_hash = ? AND created_at > datetime('now', '-1 hour')"
    )
    .bind(ipHash)
    .first<{ n: number }>();
  return (row?.n ?? 0) >= PER_IP_PER_HOUR;
}

export async function hasPendingRequest(db: D1Database, email: string): Promise<boolean> {
  const row = await db
    .prepare("SELECT id FROM access_requests WHERE email = ? AND status = 'pending'")
    .bind(email)
    .first();
  return row != null;
}

/**
 * Notify the keeper through Resend's REST API (no SDK: one fetch from the Worker).
 * Plain text only, so nothing a requester types is ever interpreted as HTML. Reply-To is
 * the requester, so answering the email answers them. Returns whether Resend accepted it.
 */
export async function notifyKeeper(req: AccessRequestInput, adminUrl: string): Promise<boolean> {
  const { RESEND_API_KEY, ACCESS_REQUEST_TO, ACCESS_REQUEST_FROM } = MAIL;
  if (!RESEND_API_KEY || !ACCESS_REQUEST_TO || !ACCESS_REQUEST_FROM) {
    console.warn('access request stored but not emailed: Resend settings are missing');
    return false;
  }

  const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ').slice(0, 80);
  const text = [
    `${req.name} has asked for an editing account on the family record.`,
    '',
    `Name:      ${req.name}`,
    `Email:     ${req.email}`,
    `Connection: ${req.relation}`,
    '',
    req.message ? `Message:\n${req.message}\n` : '(No message.)\n',
    `Review and approve it here: ${adminUrl}`,
    '',
    'Replying to this email replies to them.',
  ].join('\n');

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: ACCESS_REQUEST_FROM,
        to: ACCESS_REQUEST_TO.split(',').map((s) => s.trim()).filter(Boolean),
        reply_to: req.email,
        subject: `Edit access request from ${oneLine(req.name)}`,
        text,
      }),
    });
    if (!res.ok) {
      console.error('Resend refused the access-request email', res.status, await res.text());
      return false;
    }
    return true;
  } catch (err) {
    console.error('Resend request failed', err);
    return false;
  }
}
