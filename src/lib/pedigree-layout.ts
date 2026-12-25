/**
 * PEDIGREE LAYOUT — who goes where in the tree on the home page.
 *
 * The tree is drawn as rows (one per generation) and LANES (one per family line). The Reeve
 * patriline runs down the middle. Every other family that married in — Simms and Raven,
 * Sewell, McEneny and Dodman, Barnes — gets its own lane beside it, so that a line can be
 * read top to bottom on its own, and the point where it joins the Reeves is the bottom of
 * its lane.
 *
 * Lanes are placed so that no lane's join has to cross another lane: on each side of the
 * spine the line that married in EARLIEST sits innermost. An inner lane therefore always
 * ends above the row where the next lane out comes in, and the join runs across empty space.
 *
 * Within that frame, horizontal positions are found by a few up-and-down sweeps that pull
 * each person towards their parents (and parents towards their children), then solve for the
 * nearest positions that keep everyone in order without overlapping. That is the standard
 * layered-graph approach, cut down to what a forty-person pedigree needs. It is computed
 * from the data, not hard-coded, so adding a person moves the tree rather than breaking it.
 *
 * The tree is never wider than `maxWidth`. Everyone is kept inside that width, and a generation
 * with too many people for it wraps onto a second line. Families move whole: partners and
 * siblings stay together, and families off the Reeve patriline move first. So adding people
 * makes the tree taller, not wider, and the page doesn't have to scroll sideways.
 *
 * Positions are in node widths: x = 0 is the left edge of the leftmost node.
 */

export interface PedigreePerson {
  slug: string;
  name: string;
  generation: number;
  father?: string;
  mother?: string;
  spouses: string[];
  birthOrder: number;
}

export interface Lane {
  id: string;
  /** Surnames of the line, the married-in person's own first: "Simms · Raven". */
  label: string;
  /** The person through whom this line joins the Reeves. */
  entrant: string;
  /** -1 left of the spine, +1 right, 0 the Reeve lane itself. */
  side: -1 | 0 | 1;
}

export interface PedigreeLayout {
  x: Map<string, number>;
  laneOf: Map<string, string>;
  lanes: Lane[];
  /** Top to bottom. A generation that had to wrap has several rows, one after another. */
  rows: { generation: number; slugs: string[] }[];
  /** Total width in node widths. */
  width: number;
}

interface Options {
  /** Someone on the line of descent; the patriline is walked up from them. */
  tip: string;
  /** Slugs that should be at least this heavy when positions compete (the line of descent). */
  heavy?: Set<string>;
  /**
   * Position-only hints for people the record connects to someone without a parent link
   * (e.g. a kinsman of a step-ancestor). They pull the person towards the anchor and are
   * NOT drawn as a line, because the tree's lines mean parentage and nothing else.
   */
  anchors?: Record<string, string>;
  /**
   * The widest the tree may be, in node widths. Only a single family (partners and siblings)
   * too wide to fit on a line of its own can exceed it.
   */
  maxWidth?: number;
}

/** Gap between neighbours in the same lane, and between lanes (room for the lane band). */
const GAP_IN = 1;
const GAP_LANE = 1.45;
const SWEEPS = 12;

const surname = (name: string) =>
  name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .pop()!
    .replace(/[^\p{L}'-]/gu, '');

export function layoutPedigree(people: PedigreePerson[], opts: Options): PedigreeLayout {
  const byId = new Map(people.map((p) => [p.slug, p]));
  const has = (s?: string): s is string => !!s && byId.has(s);

  // ---- Relations ---------------------------------------------------------------------
  const children = new Map<string, string[]>();
  const partners = new Map<string, Set<string>>();
  const link = (a: string, b: string) => {
    if (!partners.has(a)) partners.set(a, new Set());
    partners.get(a)!.add(b);
  };
  for (const p of people) {
    for (const par of [p.father, p.mother]) {
      if (!has(par)) continue;
      if (!children.has(par)) children.set(par, []);
      children.get(par)!.push(p.slug);
    }
    if (has(p.father) && has(p.mother)) {
      link(p.father, p.mother);
      link(p.mother, p.father);
    }
    for (const s of p.spouses) {
      if (!has(s)) continue;
      link(p.slug, s);
      link(s, p.slug);
    }
  }
  const parentsOf = (s: string) => {
    const p = byId.get(s)!;
    return [p.father, p.mother].filter(has);
  };

  // ---- The patriline -----------------------------------------------------------------
  let top = byId.get(opts.tip);
  while (top && has(top.father)) top = byId.get(top.father);
  const patriline = new Set<string>();
  const walk = (s: string) => {
    patriline.add(s);
    for (const c of children.get(s) ?? []) if (byId.get(c)!.father === s) walk(c);
  };
  if (top) walk(top.slug);

  // ---- Lanes -------------------------------------------------------------------------
  // An entrant is someone who married into the patriline AND has a recorded parent, i.e.
  // brings a line with them. A spouse with no recorded ancestry stays beside their partner
  // in the Reeve lane: a lane of one would be a box around a single name.
  const laneOf = new Map<string, string>();
  const lanes: (Lane & { joinGen: number })[] = [];
  const entrants = people
    .filter(
      (p) =>
        !patriline.has(p.slug) &&
        parentsOf(p.slug).length > 0 &&
        [...(partners.get(p.slug) ?? [])].some((q) => patriline.has(q))
    )
    .sort((a, b) => b.generation - a.generation || a.birthOrder - b.birthOrder);

  for (const w of entrants) {
    if (laneOf.has(w.slug)) continue;
    const id = `line-${w.slug}`;
    const queue = [w.slug];
    while (queue.length) {
      const s = queue.shift()!;
      if (laneOf.has(s) || patriline.has(s)) continue;
      laneOf.set(s, id);
      queue.push(...parentsOf(s));
      queue.push(...(children.get(s) ?? []));
      queue.push(...(partners.get(s) ?? []));
    }

    // Surnames of the entrant and her blood ancestors, nearest first, father's side first.
    const names: string[] = [];
    const blood = [w.slug];
    while (blood.length) {
      const s = blood.shift()!;
      const n = surname(byId.get(s)!.name);
      if (n && !names.includes(n)) names.push(n);
      blood.push(...parentsOf(s));
    }
    lanes.push({ id, label: names.join(' · '), entrant: w.slug, side: 0, joinGen: w.generation });
  }

  // Oldest join innermost, alternating sides.
  const left: typeof lanes = [];
  const right: typeof lanes = [];
  lanes
    .sort((a, b) => b.joinGen - a.joinGen)
    .forEach((l, i) => {
      l.side = i % 2 === 0 ? -1 : 1;
      (i % 2 === 0 ? left : right).push(l);
    });
  const REEVE = 'line-reeve';
  const laneOrder = [...left.reverse().map((l) => l.id), REEVE, ...right.map((l) => l.id)];
  const laneIdx = new Map(laneOrder.map((id, i) => [id, i]));
  for (const p of people) if (!laneOf.has(p.slug)) laneOf.set(p.slug, REEVE);

  // ---- Rows and positions ------------------------------------------------------------
  const gens = [...new Set(people.map((p) => p.generation))].sort((a, b) => b - a);
  const inRowOrder = gens.map((g) => ({
    generation: g,
    slugs: people
      .filter((p) => p.generation === g)
      .sort(
        (a, b) =>
          laneIdx.get(laneOf.get(a.slug)!)! - laneIdx.get(laneOf.get(b.slug)!)! ||
          a.birthOrder - b.birthOrder ||
          a.name.localeCompare(b.name)
      )
      .map((p) => p.slug),
  }));

  const gapBetween = (a: string, b: string) => (laneOf.get(a) === laneOf.get(b) ? GAP_IN : GAP_LANE);
  /** Width of a row with everyone as close together as they may go. */
  const packed = (slugs: string[]) =>
    slugs.reduce((w, s, i) => w + (i === 0 ? 1 : gapBetween(slugs[i - 1], s)), 0);

  const maxWidth = opts.maxWidth ?? Infinity;
  /** People on the second or later line of a generation that wrapped. */
  const wrapped = new Set<string>();
  const rows = inRowOrder.flatMap(({ generation, slugs }) =>
    wrap(slugs).map((line, i) => {
      if (i > 0) line.forEach((s) => wrapped.add(s));
      return { generation, slugs: line };
    })
  );
  /** Everyone is placed between 0 and this. */
  const limit = Math.max(maxWidth, ...rows.map((r) => packed(r.slugs))) - 1;

  /** Partners and siblings within one generation, as groups that must stay on one line. */
  function families(slugs: string[]) {
    const left = new Set(slugs);
    const out: string[][] = [];
    for (const start of slugs) {
      if (!left.delete(start)) continue;
      const group = [start];
      for (const s of group) {
        const kin = [...(partners.get(s) ?? []), ...parentsOf(s).flatMap((p) => children.get(p) ?? [])];
        for (const k of kin) if (left.delete(k)) group.push(k);
      }
      out.push(slugs.filter((s) => group.includes(s)));
    }
    return out;
  }

  /** Split a generation into as many lines as it needs to fit maxWidth. */
  function wrap(slugs: string[]): string[][] {
    let stay = slugs;
    const moved: string[] = [];
    while (packed(stay) > maxWidth) {
      const groups = families(stay);
      if (groups.length < 2) break;
      const without = (g: string[]) => stay.filter((s) => !g.includes(s));
      const cost = (g: string[]) => [
        g.some((s) => patriline.has(s)) ? 1 : 0, // keep the Reeves on the first line
        packed(without(g)) > maxWidth ? 1 : 0, // then prefer a single move that is enough
        g.some((s) => laneOf.get(s) !== REEVE) ? 1 : 0, // then keep lanes unbroken
        g.length,
      ];
      const [next] = groups.sort((a, b) => {
        const [ca, cb] = [cost(a), cost(b)];
        const i = ca.findIndex((c, k) => c !== cb[k]);
        return i < 0 ? 0 : ca[i] - cb[i];
      });
      stay = without(next);
      moved.push(...next);
    }
    return moved.length ? [stay, ...wrap(slugs.filter((s) => moved.includes(s)))] : [stay];
  }

  const sideOf = new Map(lanes.map((l) => [l.id, l.side]));
  const x = new Map<string, number>();
  for (const row of rows) place(row.slugs, row.slugs.map((_, i) => i * GAP_LANE));

  function place(order: string[], targets: number[]) {
    // Isotonic regression with minimum spacing (pool-adjacent-violators): the closest
    // positions to the targets, in order, never nearer than the gap. Clamping the result to
    // the width the tree may have keeps both the order and the gaps.
    const offs: number[] = [];
    order.forEach((s, i) => {
      offs.push(i === 0 ? 0 : offs[i - 1] + gapBetween(order[i - 1], s));
    });
    const blocks: { sum: number; w: number; n: number }[] = [];
    order.forEach((s, i) => {
      const w = opts.heavy?.has(s) ? 4 : 1;
      blocks.push({ sum: (targets[i] - offs[i]) * w, w, n: 1 });
      while (blocks.length > 1) {
        const b = blocks[blocks.length - 1];
        const a = blocks[blocks.length - 2];
        if (a.sum / a.w <= b.sum / b.w) break;
        blocks.pop();
        a.sum += b.sum;
        a.w += b.w;
        a.n += b.n;
      }
    });
    const last = limit - offs[offs.length - 1];
    let i = 0;
    for (const b of blocks) {
      const start = Math.max(0, Math.min(b.sum / b.w, last));
      for (let k = 0; k < b.n; k++, i++) x.set(order[i], start + offs[i]);
    }
  }

  const mean = (xs: string[]) => {
    const v = xs.filter((s) => x.has(s)).map((s) => x.get(s)!);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined;
  };

  function sweep(row: { slugs: string[] }, dir: 'down' | 'up', reorder = true) {
    const key = new Map<string, number>();
    const near = (s: string) => {
      const up = [...parentsOf(s), ...(opts.anchors?.[s] && has(opts.anchors[s]) ? [opts.anchors[s]] : [])];
      const down = children.get(s) ?? [];
      // Lean on the direction of the sweep, but listen to the other side too: a person
      // pulled only by their parents ignores where their own children had to go.
      const [first, second] = dir === 'down' ? [up, down] : [down, up];
      const a = mean(first);
      const b = mean(second);
      if (a === undefined) return b;
      if (b === undefined) return a;
      return (2 * a + b) / 3;
    };
    // Siblings who would land on the same spot keep birth order.
    for (const s of row.slugs) {
      // A lane on a wrapped line goes to its own edge of the tree. Pulled towards its children
      // it would sit across the Reeve line on its way down from the line above.
      const side = wrapped.has(s) ? sideOf.get(laneOf.get(s)!) : 0;
      const k = side ? (side < 0 ? 0 : limit) : near(s);
      if (k !== undefined) key.set(s, k + byId.get(s)!.birthOrder * 0.02);
    }
    // Nobody to pull towards: sit just beside a partner who has, else stay put. One such
    // partner sits to the right; several are shared out, earliest first, on both sides, so
    // that the person they all married stays in the middle, under their own parents.
    const beside = new Map<string, string[]>();
    for (const s of row.slugs) {
      if (key.has(s)) continue;
      const mate = [...(partners.get(s) ?? [])].find((q) => key.has(q));
      if (!mate) key.set(s, x.get(s)!);
      else beside.set(mate, [...(beside.get(mate) ?? []), s]);
    }
    for (const [mate, others] of beside) {
      others.sort((a, b) => byId.get(a)!.birthOrder - byId.get(b)!.birthOrder);
      const before = Math.floor(others.length / 2);
      // Outside any partner already placed by their children, so that a couple with children
      // stay next to each other.
      const couple = [mate, ...(partners.get(mate) ?? [])].filter(
        (s) => key.has(s) && laneOf.get(s) === laneOf.get(mate)
      );
      const from = Math.min(...couple.map((s) => key.get(s)!));
      const to = Math.max(...couple.map((s) => key.get(s)!));
      others.forEach((s, i) =>
        key.set(s, i < before ? from + (i - before) * 0.005 : to + (i - before + 1) * 0.005)
      );
    }
    const prev = new Map(row.slugs.map((s, i) => [s, i]));
    if (reorder) row.slugs.sort(
      (a, b) =>
        laneIdx.get(laneOf.get(a)!)! - laneIdx.get(laneOf.get(b)!)! ||
        key.get(a)! - key.get(b)! ||
        prev.get(a)! - prev.get(b)!
    );
    place(row.slugs, row.slugs.map((s) => key.get(s)!));
  }

  for (let i = 0; i < SWEEPS; i++) {
    for (const row of rows) sweep(row, 'down');
    for (const row of [...rows].reverse()) sweep(row, 'up');
  }

  // Sweeps settle on good positions but can leave a pair the wrong way round, e.g. a man
  // with two wives beside both of them instead of between. Tidy that with adjacent swaps
  // inside a lane wherever a swap removes crossing lines, then re-place with order fixed.
  const edgesBetween = (upper: string[], lower: string[]) => {
    const pos = new Map<string, number>();
    upper.forEach((s, i) => pos.set(s, i));
    lower.forEach((s, i) => pos.set(s, 1000 + i));
    const out: [number, number][] = [];
    for (const c of lower) for (const p of parentsOf(c)) if (pos.has(p) && pos.get(p)! < 1000) out.push([pos.get(p)!, pos.get(c)! - 1000]);
    return out;
  };
  const crossings = (upper: string[], lower: string[]) => {
    const e = edgesBetween(upper, lower);
    let n = 0;
    for (let i = 0; i < e.length; i++)
      for (let j = i + 1; j < e.length; j++)
        if ((e[i][0] - e[j][0]) * (e[i][1] - e[j][1]) < 0) n++;
    return n;
  };
  // Against every line of the generations either side, since either may have wrapped.
  const around = (r: number) => {
    const g = gens.indexOf(rows[r].generation);
    return rows.reduce((n, other) => {
      const og = gens.indexOf(other.generation);
      if (og === g - 1) return n + crossings(other.slugs, rows[r].slugs);
      if (og === g + 1) return n + crossings(rows[r].slugs, other.slugs);
      return n;
    }, 0);
  };
  for (let pass = 0; pass < 4; pass++) {
    let improved = false;
    rows.forEach((row, r) => {
      for (let i = 0; i + 1 < row.slugs.length; i++) {
        const [a, b] = [row.slugs[i], row.slugs[i + 1]];
        if (laneOf.get(a) !== laneOf.get(b)) continue;
        const before = around(r);
        row.slugs[i] = b;
        row.slugs[i + 1] = a;
        if (around(r) < before) improved = true;
        else {
          row.slugs[i] = a;
          row.slugs[i + 1] = b;
        }
      }
    });
    if (!improved) break;
  }
  for (let i = 0; i < 4; i++) {
    for (const row of rows) sweep(row, 'down', false);
    for (const row of [...rows].reverse()) sweep(row, 'up', false);
  }
  for (const row of rows) sweep(row, 'down', false);

  // Normalise to start at 0.
  const min = Math.min(...x.values());
  for (const [s, v] of x) x.set(s, +(v - min).toFixed(3));
  const width = Math.max(...x.values()) + 1;

  const reeve: Lane = { id: REEVE, label: 'Reeve', entrant: top?.slug ?? '', side: 0 };
  return {
    x,
    laneOf,
    lanes: [reeve, ...lanes.map(({ joinGen, ...l }) => l)],
    rows,
    width,
  };
}
