import { unified } from '@astrojs/markdown-remark';
import remarkWiki from '../../plugins/remark-wiki.mjs';
import remarkCite from '../../plugins/remark-cite.mjs';
import remarkRecord from '../../plugins/remark-record.mjs';
import { validateFrontmatter, type CollectionName } from './schemas';
import { getSlugIndex, getSourceSlugs } from './content';

export interface RenderedEntry {
  html: string;
  citedSources: string[];
  data: Record<string, any>;
}

/**
 * Request-time markdown rendering — the same unified pipeline the build uses for the git
 * snapshot, with the wiki-link index and known-source set drawn from D1 instead of the
 * filesystem. Single entry point shared by the public pages, draft previews and the editor's
 * live-preview endpoint, so the emitted markup (a.cite/data-cite, a.xref) is identical
 * everywhere and Base.astro's tooltip contract holds.
 */
export async function renderEntry(
  db: D1Database,
  collection: CollectionName,
  slug: string,
  { frontmatter, body }: { frontmatter: unknown; body: string },
  { validate = true }: { validate?: boolean } = {}
): Promise<RenderedEntry> {
  // Draft previews pass validate: false — work-in-progress frontmatter may not satisfy the
  // schema yet, and a preview that refuses to render is no help to the person mid-edit.
  const data = validate
    ? (validateFrontmatter(collection, frontmatter) as Record<string, any>)
    : ((frontmatter ?? {}) as Record<string, any>);
  const [index, known] = await Promise.all([getSlugIndex(db), getSourceSlugs(db)]);
  const processor = unified({
    gfm: true,
    smartypants: true,
    remarkPlugins: [
      // Before remark-cite, so citation markers in a record's caption become citations.
      remarkRecord,
      [remarkWiki, { index }],
      [remarkCite, { known }],
    ],
  });
  // syntaxHighlight: false is load-bearing — the shared-options default is shiki, which
  // would drag megabytes into the Worker bundle. No page on this site has code blocks.
  const renderer = await processor.createRenderer({ syntaxHighlight: false });
  const result = await renderer.render(body, { frontmatter: data });
  return {
    html: result.code,
    citedSources: (result.metadata.frontmatter as any)?.citedSources ?? [],
    data,
  };
}
