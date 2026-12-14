import type { CollectionName } from './schemas';
import { runtimeSchemas } from './schemas';

/**
 * A draft is a full proposed state of one entry, visible to every signed-in user; any of
 * them may promote it. Saving tolerates schema-invalid work in progress — only promotion
 * insists on validity.
 */

export interface Draft {
  id: string;
  collection: CollectionName;
  slug: string;
  frontmatter: Record<string, any>;
  body: string;
  authorId: number;
  authorEmail: string;
  status: 'draft' | 'promoted' | 'discarded';
  isNew: boolean;
  baseUpdatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

function inflate(row: any): Draft {
  return {
    id: row.id,
    collection: row.collection,
    slug: row.slug,
    frontmatter: JSON.parse(row.frontmatter),
    body: row.body,
    authorId: row.author_id,
    authorEmail: row.author_email ?? '',
    status: row.status,
    isNew: !!row.is_new,
    baseUpdatedAt: row.base_updated_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const SELECT = `SELECT d.*, u.email AS author_email FROM drafts d JOIN users u ON u.id = d.author_id`;

export async function getDraft(db: D1Database, id: string): Promise<Draft | null> {
  const row = await db.prepare(`${SELECT} WHERE d.id = ?`).bind(id).first();
  return row ? inflate(row) : null;
}

export async function listDrafts(db: D1Database, status?: string): Promise<Draft[]> {
  const q = status
    ? db.prepare(`${SELECT} WHERE d.status = ? ORDER BY d.updated_at DESC`).bind(status)
    : db.prepare(`${SELECT} ORDER BY d.updated_at DESC`);
  const { results } = await q.all();
  return results.map(inflate);
}

/** A user's live draft for an entry, so editing resumes rather than forking. */
export async function findLiveDraft(
  db: D1Database,
  collection: CollectionName,
  slug: string,
  authorId: number
): Promise<Draft | null> {
  const row = await db
    .prepare(`${SELECT} WHERE d.collection = ? AND d.slug = ? AND d.author_id = ? AND d.status = 'draft'`)
    .bind(collection, slug, authorId)
    .first();
  return row ? inflate(row) : null;
}

export async function createDraft(
  db: D1Database,
  args: {
    collection: CollectionName;
    slug: string;
    frontmatter: Record<string, any>;
    body: string;
    authorId: number;
    isNew: boolean;
    baseUpdatedAt: string | null;
  }
): Promise<string> {
  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO drafts (id, collection, slug, frontmatter, body, author_id, is_new, base_updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      args.collection,
      args.slug,
      JSON.stringify(args.frontmatter),
      args.body,
      args.authorId,
      args.isNew ? 1 : 0,
      args.baseUpdatedAt
    )
    .run();
  return id;
}

export async function updateDraft(
  db: D1Database,
  id: string,
  frontmatter: Record<string, any>,
  body: string
): Promise<void> {
  await db
    .prepare("UPDATE drafts SET frontmatter = ?, body = ?, updated_at = datetime('now') WHERE id = ? AND status = 'draft'")
    .bind(JSON.stringify(frontmatter), body, id)
    .run();
}

/** Has the public entry moved since this draft was seeded from it? */
export function isStale(draft: Draft, contentUpdatedAt: string | null | undefined): boolean {
  if (draft.isNew || !draft.baseUpdatedAt) return false;
  return !!contentUpdatedAt && contentUpdatedAt !== draft.baseUpdatedAt;
}

/** Non-blocking schema check for save-time warnings and the preview page. */
export function draftIssues(draft: Draft): string[] {
  const parsed = runtimeSchemas[draft.collection].safeParse(draft.frontmatter);
  if (parsed.success) return [];
  return parsed.error.issues.map((i: any) => `${i.path.join('.') || '(entry)'}: ${i.message}`);
}

/**
 * Make the draft public: validate strictly, then in one transactional batch upsert the
 * content row (the 0001 trigger snapshots the previous public state to content_versions)
 * and mark the draft promoted. Returns the validated data or throws ZodError.
 */
export async function promoteDraft(db: D1Database, draft: Draft, promotedBy: string): Promise<void> {
  const data = runtimeSchemas[draft.collection].parse(draft.frontmatter);
  await db.batch([
    db
      .prepare(
        `INSERT INTO content (collection, slug, frontmatter, body, updated_at, updated_by)
         VALUES (?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'), ?)
         ON CONFLICT(collection, slug) DO UPDATE SET
           frontmatter = excluded.frontmatter, body = excluded.body,
           updated_at = excluded.updated_at, updated_by = excluded.updated_by`
      )
      .bind(draft.collection, draft.slug, JSON.stringify(data), draft.body, promotedBy),
    db.prepare("UPDATE drafts SET status = 'promoted', updated_at = datetime('now') WHERE id = ?").bind(draft.id),
  ]);
}

export async function discardDraft(db: D1Database, id: string): Promise<void> {
  await db
    .prepare("UPDATE drafts SET status = 'discarded', updated_at = datetime('now') WHERE id = ? AND status = 'draft'")
    .bind(id)
    .run();
}
