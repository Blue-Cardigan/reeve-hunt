import fs from 'node:fs';
import path from 'node:path';
import { visit } from 'unist-util-visit';

/**
 * [[slug]] and [[slug|link text]] → a resolved cross-reference.
 *
 * The wiki syntax exists so that a biography can be written as prose and cross-linked
 * afterwards without the author having to remember which collection anybody lives in. The
 * slug→collection map is built once, from the filesystem, at plugin construction.
 *
 * An unresolved link is NOT silently dropped. It renders as a visible broken reference and
 * logs a warning, because a family record whose links quietly stop working is worse than one
 * that admits it. See STYLE-GUIDE.md §6.
 */

const COLLECTIONS = ['people', 'things', 'places'];

function buildIndex(contentDir) {
  /** @type {Map<string, string>} slug → url */
  const index = new Map();
  for (const collection of COLLECTIONS) {
    const dir = path.join(contentDir, collection);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.md')) continue;
      index.set(file.replace(/\.md$/, ''), `/${collection}/${file.replace(/\.md$/, '')}`);
    }
  }
  return index;
}

const WIKI = /\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]/g;

export function remarkWiki({ contentDir = 'src/content' } = {}) {
  // Built once per dev-server start. Adding a new person needs a restart, which is the
  // right trade for not stat-ing the disk on every paragraph of every rebuild.
  const index = buildIndex(contentDir);

  return (tree, file) => {
    visit(tree, 'text', (node, i, parent) => {
      if (!parent || typeof i !== 'number') return;
      if (!node.value.includes('[[')) return;

      const out = [];
      let last = 0;
      WIKI.lastIndex = 0;
      let m;

      while ((m = WIKI.exec(node.value)) !== null) {
        const [raw, slug, label] = m;
        const text = (label ?? slug).trim();
        const href = index.get(slug.trim());

        if (m.index > last) out.push({ type: 'text', value: node.value.slice(last, m.index) });

        if (href) {
          out.push({
            type: 'html',
            value: `<a class="xref" href="${href}" data-xref="${slug.trim()}">${text}</a>`,
          });
        } else {
          console.warn(
            `[remark-wiki] unresolved cross-reference "${slug.trim()}" in ${file.path ?? 'unknown file'}`
          );
          out.push({
            type: 'html',
            value: `<span class="xref xref--broken" title="No entry for “${slug.trim()}” yet">${text}</span>`,
          });
        }
        last = m.index + raw.length;
      }

      if (!out.length) return;
      if (last < node.value.length) out.push({ type: 'text', value: node.value.slice(last) });
      parent.children.splice(i, 1, ...out);
      return i + out.length;
    });
  };
}

export default remarkWiki;
