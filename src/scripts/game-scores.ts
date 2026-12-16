/**
 * Client half of the minigame leaderboards (see src/pages/api/scores.ts). No accounts: the
 * name a player types is remembered in localStorage so the next save is one tap.
 */

const NAME_KEY = 'reeve-games-name';

interface Row {
  name: string;
  score: number;
}

function fmt(box: HTMLElement, n: number) {
  return (box.dataset.format ?? '{n}').replace('{n}', n.toLocaleString('en-GB'));
}

function render(box: HTMLElement, rows: Row[], mine?: string) {
  const list = box.querySelector<HTMLOListElement>('.gs-list')!;
  list.replaceChildren();
  if (!rows.length) {
    const li = document.createElement('li');
    li.className = 'muted';
    li.textContent = 'No scores yet. Be the first.';
    list.append(li);
    return;
  }
  for (const r of rows) {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = r.name;
    const score = document.createElement('b');
    score.textContent = fmt(box, r.score);
    li.append(name, score);
    if (mine && r.name.toLowerCase() === mine.toLowerCase()) li.classList.add('is-mine');
    list.append(li);
  }
}

async function load(box: HTMLElement) {
  try {
    const res = await fetch(`/api/scores?game=${encodeURIComponent(box.dataset.scores!)}`);
    const data = await res.json();
    render(box, data.top ?? [], localStorage.getItem(NAME_KEY) ?? undefined);
  } catch {
    render(box, []);
  }
}

/** Wire up every scoreboard inside `root` (call once per widget). */
export function initScores(root: HTMLElement) {
  const box = root.querySelector<HTMLElement>('.game-scores');
  if (!box) return;
  const board = box.querySelector<HTMLDetailsElement>('.gs-board')!;
  let loaded = false;
  board.addEventListener('toggle', () => {
    if (board.open && !loaded) {
      loaded = true;
      load(box);
    }
  });

  const form = box.querySelector<HTMLFormElement>('.gs-save')!;
  const input = form.querySelector<HTMLInputElement>('input[name="name"]')!;
  const status = form.querySelector<HTMLElement>('.gs-status')!;
  form.querySelector('.gs-skip')!.addEventListener('click', () => (form.hidden = true));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = input.value.trim();
    const score = Number(form.dataset.score);
    if (!name || !Number.isFinite(score)) return;
    localStorage.setItem(NAME_KEY, name);
    status.textContent = 'Saving…';
    try {
      const res = await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game: box.dataset.scores, name, score }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'failed');
      form.hidden = true;
      render(box, data.top ?? [], name);
      loaded = true;
      board.open = true;
      const r = box.querySelector<HTMLElement>('.gs-result')!;
      r.textContent = '';
      board.querySelector('summary')!.textContent = `Best scores · you placed ${ordinal(data.rank)}`;
    } catch (err) {
      status.textContent =
        (err as Error).message === 'too many scores this hour'
          ? 'That is a lot of games for one hour. Try saving again later.'
          : 'Could not save just now. Your score is still shown above.';
    }
  });
}

function ordinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/** Show the save form for a finished round. `line` is a sentence describing the result. */
export function offerScore(root: HTMLElement, score: number, line?: string) {
  const box = root.querySelector<HTMLElement>('.game-scores');
  if (!box) return;
  const form = box.querySelector<HTMLFormElement>('.gs-save')!;
  form.dataset.score = String(score);
  form.hidden = false;
  form.querySelector<HTMLElement>('.gs-status')!.textContent = '';
  box.querySelector<HTMLElement>('.gs-result')!.textContent =
    line ?? `You scored ${fmt(box, score)}.`;
  const input = form.querySelector<HTMLInputElement>('input[name="name"]')!;
  input.value = localStorage.getItem(NAME_KEY) ?? '';
}

/** Pick n distinct items. */
export function sample<T>(arr: readonly T[], n: number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}
