/**
 * A record image, with its typed transcription, set into the prose.
 *
 *     ![Burial register, Thornham, 1833 [^dodman-records]](/sources/dodman/burials-1833.jpg)
 *
 *     > Alfred Dodman. Thornham. May 13th. 5.
 *
 * An image standing alone in its paragraph becomes a <figure class="record">: the scan,
 * linked to the full-size file, and the alt text as its caption. If a blockquote follows
 * immediately, it is taken into the figure as the typed transcription, so the reader can
 * compare the two by eye. Citation markers in the alt text survive into the caption (this
 * plugin runs before remark-cite) and are stripped from the img alt attribute.
 *
 * Each figure gets an id made from its caption (or, with no caption, its file name), and a
 * "#" link in the caption, so a single record can be linked to directly:
 * /people/martin-dodman#the-titchwell-burial-register-1854-no-109.
 *
 * An image inside running text is left alone. Pure: no options, no I/O, so the build and
 * the request-time renderer (src/lib/render.ts) behave identically.
 */

const CITE = /\s*\[\^[a-z0-9-]+\]/gi;

const isBlank = (n) => n.type === 'text' && !n.value.trim();

function loneImage(node) {
  if (node.type !== 'paragraph') return undefined;
  const kids = node.children.filter((c) => !isBlank(c));
  return kids.length === 1 && kids[0].type === 'image' ? kids[0] : undefined;
}

const el = (hName, hProperties, children = []) => ({
  type: 'recordPart',
  data: { hName, hProperties },
  children,
});

/** Lower-case, ASCII, hyphenated; capped so a long caption still gives a usable link. */
function slugify(text) {
  const words = text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  let out = '';
  for (const w of words) {
    if (out && out.length + w.length + 1 > 60) break;
    out = out ? `${out}-${w}` : w;
  }
  // A cut mid-phrase leaves "...entry-no-1-in-the"; drop the dangling small words.
  out = out.replace(/(-(?:the|a|an|of|in|and|to|at|for|by|with|on|his|her|their))+$/, '');
  return out || 'record';
}

export function remarkRecord() {
  return (tree) => {
    walk(tree, new Set());
  };
}

function walk(parent, used) {
  if (!Array.isArray(parent.children)) return;
  for (let i = 0; i < parent.children.length; i++) {
    const node = parent.children[i];
    const img = loneImage(node);
    if (!img) {
      walk(node, used);
      continue;
    }

    const caption = (img.alt ?? '').trim().replace(/\s+(\[\^)/g, '$1');
    const alt = caption.replace(CITE, '').trim();
    const next = parent.children[i + 1];
    const typed = next && next.type === 'blockquote' ? next : undefined;

    const file = (img.url ?? '').split('/').pop()?.replace(/\.[a-z0-9]+$/i, '') ?? '';
    const base = slugify(alt || file);
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    const anchor = el('a', { className: ['anchor'], href: `#${id}`, ariaLabel: 'Link to this record' }, [
      { type: 'text', value: '#' },
    ]);

    const children = [
      el('a', { className: ['record-scan'], href: img.url }, [
        el('img', { src: img.url, alt, loading: 'lazy', decoding: 'async' }),
      ]),
    ];
    children.push(
      el('figcaption', {}, caption ? [{ type: 'text', value: `${caption} ` }, anchor] : [anchor])
    );
    if (typed) {
      children.push(
        el('div', { className: ['record-typed'] }, [
          el('p', { className: ['record-label'] }, [{ type: 'text', value: 'Typed transcription' }]),
          ...typed.children,
        ])
      );
    }

    parent.children.splice(i, typed ? 2 : 1, el('figure', { className: ['record'], id }, children));
  }
}

export default remarkRecord;
