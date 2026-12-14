import { EditorView, basicSetup } from 'codemirror';
import { markdown } from '@codemirror/lang-markdown';

/**
 * The body editor. Progressive enhancement over a plain <textarea>: without JavaScript the
 * form still posts the textarea; with it, CodeMirror takes over, the toolbar appears, and
 * the preview pane renders through the site's real markdown pipeline via /api/preview.
 */

const form = document.getElementById('editor-form') as HTMLFormElement | null;
const source = document.getElementById('body-source') as HTMLTextAreaElement | null;
const mount = document.getElementById('cm-mount');
const config = JSON.parse(document.getElementById('editor-config')?.textContent ?? '{}');

if (form && source && mount) {
  source.hidden = true;
  document.querySelector<HTMLElement>('.editor-toolbar')?.removeAttribute('hidden');

  const theme = EditorView.theme({
    '&': {
      backgroundColor: 'var(--paper-raised)',
      color: 'var(--ink)',
      fontSize: 'var(--step-0)',
      minHeight: '24rem',
      border: '1px solid var(--rule)',
    },
    '.cm-content': { fontFamily: 'var(--font-body)', lineHeight: '1.6', padding: '0.75rem' },
    '.cm-gutters': { backgroundColor: 'var(--paper-sunk)', color: 'var(--ink-faint)', border: 'none' },
    '&.cm-focused': { outline: '2px solid var(--seal-soft)' },
    '.cm-activeLine': { backgroundColor: 'transparent' },
  });

  const view = new EditorView({
    doc: source.value,
    parent: mount,
    extensions: [basicSetup, markdown(), theme, EditorView.lineWrapping, EditorView.updateListener.of((u) => u.docChanged && schedulePreview())],
  });

  form.addEventListener('submit', () => {
    source.value = view.state.doc.toString();
  });

  // ---- toolbar ---------------------------------------------------------------------------

  function wrapSelection(marker: string) {
    const { from, to } = view.state.selection.main;
    const selected = view.state.sliceDoc(from, to);
    const already = selected.startsWith(marker) && selected.endsWith(marker) && selected.length >= marker.length * 2;
    const next = already
      ? selected.slice(marker.length, selected.length - marker.length)
      : `${marker}${selected || 'text'}${marker}`;
    view.dispatch({
      changes: { from, to, insert: next },
      selection: { anchor: from, head: from + next.length },
    });
    view.focus();
  }

  function insertAtCursor(text: string, selectFrom?: number, selectTo?: number) {
    const { from, to } = view.state.selection.main;
    view.dispatch({
      changes: { from, to, insert: text },
      selection:
        selectFrom !== undefined
          ? { anchor: from + selectFrom, head: from + (selectTo ?? selectFrom) }
          : { anchor: from + text.length },
    });
    view.focus();
  }

  const commands: Record<string, () => void> = {
    bold: () => wrapSelection('**'),
    italic: () => wrapSelection('*'),
    heading: () => {
      const line = view.state.doc.lineAt(view.state.selection.main.from);
      view.dispatch({ changes: { from: line.from, to: line.from, insert: '## ' } });
      view.focus();
    },
    link: () => {
      const { from, to } = view.state.selection.main;
      const selected = view.state.sliceDoc(from, to) || 'link text';
      const text = `[${selected}](url)`;
      insertAtCursor(text, text.length - 4, text.length - 1);
    },
    wiki: () => openPicker('wiki'),
    cite: () => openPicker('cite'),
  };

  document.querySelectorAll<HTMLButtonElement>('.editor-toolbar [data-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => commands[btn.dataset.cmd!]?.());
  });

  // ---- pickers ---------------------------------------------------------------------------

  type SlugLabel = { slug: string; label: string };
  let slugLists: Record<string, SlugLabel[]> | null = null;

  const dialog = document.getElementById('picker') as HTMLDialogElement;
  const filter = document.getElementById('picker-filter') as HTMLInputElement;
  const list = document.getElementById('picker-list') as HTMLUListElement;
  const title = document.getElementById('picker-title')!;
  let pickerMode: 'wiki' | 'cite' = 'wiki';

  async function openPicker(mode: 'wiki' | 'cite') {
    pickerMode = mode;
    slugLists ??= await fetch('/api/slugs').then((r) => r.json());
    title.textContent = mode === 'wiki' ? 'Link to an entry' : 'Cite a source';
    filter.value = '';
    renderPickerList('');
    dialog.showModal();
    filter.focus();
  }

  function pickerEntries(): Array<SlugLabel & { group?: string }> {
    if (!slugLists) return [];
    if (pickerMode === 'cite') return slugLists.sources;
    return (['people', 'things', 'places'] as const).flatMap((c) =>
      slugLists![c].map((e) => ({ ...e, group: c }))
    );
  }

  function renderPickerList(q: string) {
    const needle = q.toLowerCase();
    const matches = pickerEntries()
      .filter((e) => e.label.toLowerCase().includes(needle) || e.slug.includes(needle))
      .slice(0, 30);
    list.innerHTML = '';
    for (const e of matches) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = e.label;
      const small = document.createElement('small');
      small.textContent = e.group ? ` ${e.group}/${e.slug}` : ` ${e.slug}`;
      btn.appendChild(small);
      btn.addEventListener('click', () => {
        dialog.close();
        if (pickerMode === 'cite') {
          insertAtCursor(`[^${e.slug}]`);
        } else {
          const { from, to } = view.state.selection.main;
          const selected = view.state.sliceDoc(from, to);
          insertAtCursor(`[[${e.slug}|${selected || e.label}]]`);
        }
      });
      li.appendChild(btn);
      list.appendChild(li);
    }
    if (!matches.length) list.innerHTML = '<li class="app-hint">nothing matches</li>';
  }

  filter.addEventListener('input', () => renderPickerList(filter.value));
  filter.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      list.querySelector('button')?.click();
    }
  });

  // ---- live preview ----------------------------------------------------------------------

  const pane = document.getElementById('preview-pane')!;
  const issuesList = document.getElementById('preview-issues')!;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let seq = 0;

  function collectFrontmatter(): Record<string, unknown> {
    const fd = new FormData(form!);
    const out: Record<string, unknown> = {};
    for (const key of new Set(fd.keys())) {
      if (!key.startsWith('fm_')) continue;
      const field = key.slice(3);
      const input = form!.querySelector<HTMLInputElement>(`[name="${key}"]`);
      const all = fd.getAll(key).map(String);
      if (input?.type === 'checkbox' && form!.querySelectorAll(`[name="${key}"]`).length > 1) {
        out[field] = all;
      } else if (input?.type === 'checkbox') {
        out[field] = true;
      } else if (input?.type === 'number' && all[0] !== '') {
        out[field] = Number(all[0]);
      } else if (all[0] !== '') {
        out[field] = all[0];
      }
    }
    return out;
  }

  async function refreshPreview() {
    const mySeq = ++seq;
    const res = await fetch('/api/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        collection: config.collection,
        slug: config.slug,
        frontmatter: collectFrontmatter(),
        body: view.state.doc.toString(),
      }),
    });
    if (!res.ok || mySeq !== seq) return; // a newer keystroke owns the pane
    const { html, issues } = await res.json();
    pane.innerHTML = html;
    issuesList.innerHTML = '';
    for (const issue of issues ?? []) {
      const li = document.createElement('li');
      li.textContent = issue;
      issuesList.appendChild(li);
    }
  }

  function schedulePreview() {
    clearTimeout(timer);
    timer = setTimeout(refreshPreview, 600);
  }

  form.addEventListener('input', schedulePreview);
  refreshPreview();

  // Citation markers in the preview open their tooltip via Base.astro's listener; the second
  // tap must never navigate away from an unsaved editor.
  pane.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) e.preventDefault();
  });
}
