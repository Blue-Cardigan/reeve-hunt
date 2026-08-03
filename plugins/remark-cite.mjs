import fs from 'node:fs';
import path from 'node:path';
import { visit } from 'unist-util-visit';

/**
 * [^source-slug] → a numbered citation marker.
 *
 * Two-stage interaction, which is the whole point of the design: the FIRST tap opens a
 * tooltip carrying the source's one-line description, and the SECOND tap (on an already-open
 * marker) follows the link to the source page. That lets a reader check provenance without
 * losing their place, and still get to the scan if they want it. The markup here is a plain
 * anchor, so with JavaScript off the first tap simply navigates — degraded, not broken.
 *
 * Numbering is per-document and stable: the same source cited twice keeps one number.
 */

function knownSources(dir) {
  if (!fs.existsSync(dir)) return new Set();
  return new Set(
    fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, ''))
  );
}

const CITE = /\[\^([a-z0-9-]+)\]/gi;

export function remarkCite({ sourcesDir = 'src/content/sources' } = {}) {
  const known = knownSources(sourcesDir);

  return (tree, file) => {
    /** @type {Map<string, number>} slug → footnote number within this document */
    const numbers = new Map();

    visit(tree, 'text', (node, i, parent) => {
      if (!parent || typeof i !== 'number') return;
      if (!node.value.includes('[^')) return;

      const out = [];
      let last = 0;
      CITE.lastIndex = 0;
      let m;

      while ((m = CITE.exec(node.value)) !== null) {
        const [raw, slug] = m;

        if (!known.has(slug)) {
          console.warn(
            `[remark-cite] unknown source "${slug}" in ${file.path ?? 'unknown file'}`
          );
          // Leave the raw marker in the text so it is visible in review rather than silently
          // vanishing from a page that claims to be sourced.
          continue;
        }

        if (m.index > last) out.push({ type: 'text', value: node.value.slice(last, m.index) });

        if (!numbers.has(slug)) numbers.set(slug, numbers.size + 1);
        const n = numbers.get(slug);

        out.push({
          type: 'html',
          value:
            `<a class="cite" href="/sources/${slug}" data-cite="${slug}" ` +
            `aria-describedby="cite-tip" role="doc-noteref">${n}</a>`,
        });
        last = m.index + raw.length;
      }

      if (!out.length) return;
      if (last < node.value.length) out.push({ type: 'text', value: node.value.slice(last) });
      parent.children.splice(i, 1, ...out);
      return i + out.length;
    });

    // Hand the ordered slug list to the page so it can render a "Sources" list at the foot.
    file.data.astro ??= {};
    file.data.astro.frontmatter ??= {};
    file.data.astro.frontmatter.citedSources = [...numbers.keys()];
  };
}

export default remarkCite;
