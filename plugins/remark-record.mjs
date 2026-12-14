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

export function remarkRecord() {
  return (tree) => {
    walk(tree);
  };
}

function walk(parent) {
  if (!Array.isArray(parent.children)) return;
  for (let i = 0; i < parent.children.length; i++) {
    const node = parent.children[i];
    const img = loneImage(node);
    if (!img) {
      walk(node);
      continue;
    }

    const caption = (img.alt ?? '').trim().replace(/\s+(\[\^)/g, '$1');
    const alt = caption.replace(CITE, '').trim();
    const next = parent.children[i + 1];
    const typed = next && next.type === 'blockquote' ? next : undefined;

    const children = [
      el('a', { className: ['record-scan'], href: img.url }, [
        el('img', { src: img.url, alt, loading: 'lazy', decoding: 'async' }),
      ]),
    ];
    if (caption) children.push(el('figcaption', {}, [{ type: 'text', value: caption }]));
    if (typed) {
      children.push(
        el('div', { className: ['record-typed'] }, [
          el('p', { className: ['record-label'] }, [{ type: 'text', value: 'Typed transcription' }]),
          ...typed.children,
        ])
      );
    }

    parent.children.splice(i, typed ? 2 : 1, el('figure', { className: ['record'] }, children));
  }
}

export default remarkRecord;
