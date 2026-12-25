/**
 * THE TRUNK: the pedigree arranged for a narrow screen.
 *
 * A phone has height to spare and no width, so the wide tree's rows of siblings are the wrong
 * shape for it. Here the line of descent runs straight down the page, one generation per step,
 * each person beside whoever they married. Everyone else hangs off the step they belong to:
 *
 *   - a family that married in (its ancestors and their other children) sits just above the
 *     marriage, because those people came first;
 *   - brothers and sisters off the line sit just below their parents, each with all of their
 *     own descendants;
 *   - where the line divides (John and Peter), the two arms stand side by side.
 *
 * It is worked out from the same parent and spouse links as the wide tree, so a new person
 * finds a place without anyone editing this file. Whoever can't be reached by those links is
 * listed beside their own generation, so that nobody silently goes missing from the phone.
 */

export interface TrunkPerson {
  slug: string;
  generation: number;
  father?: string;
  mother?: string;
  spouses: string[];
  birthOrder: number;
}

/** Someone, whoever they had children with or married, and everyone descended from them. */
export interface Twig {
  slug: string;
  partners: string[];
  children: Twig[];
}

export interface MarriedIn {
  slug: string;
  /** Their other partners, off the line. */
  others: string[];
  /** Their own forebears, eldest first. Empty when no parent is recorded. */
  forebears: Twig[];
}

export interface Step {
  slug: string;
  partners: MarriedIn[];
  /** Children who are not on the line, with their own families. */
  offLine: Twig[];
  /**
   * People who belong beside this step without a recorded parent or marriage to join them:
   * kin of someone here (`of`), or simply of the same generation.
   */
  kin: { slug: string; of?: string }[];
}

export interface Trunk {
  /** The single line, eldest first. */
  steps: Step[];
  /** The arms after the line divides; empty if it never does. */
  arms: Step[];
}

interface Options {
  /** Everyone on the highlighted line of descent. */
  line: Set<string>;
  /** Same meaning as in layoutPedigree: near this person, but not by a recorded link. */
  anchors?: Record<string, string>;
}

/** Everyone in a twig: the person, their partners and all descendants. */
export const twigMembers = (t: Twig): string[] => [
  t.slug,
  ...t.partners,
  ...t.children.flatMap(twigMembers),
];

export function buildTrunk(people: TrunkPerson[], { line, anchors = {} }: Options): Trunk {
  const byId = new Map(people.map((p) => [p.slug, p]));
  const has = (s?: string): s is string => !!s && byId.has(s);
  const parentsOf = (s: string) => [byId.get(s)!.father, byId.get(s)!.mother].filter(has);
  const inOrder = (a: TrunkPerson, b: TrunkPerson) =>
    b.generation - a.generation || a.birthOrder - b.birthOrder;

  const childrenOf = (s: string) =>
    people
      .filter((p) => p.father === s || p.mother === s)
      .sort(inOrder)
      .map((p) => p.slug);

  /** In order of marriage as far as the record shows it: by eldest child, then by birthOrder,
   *  which is how the wide tree orders several partners too. */
  const partnersOf = (s: string) => {
    const found = new Set<string>();
    for (const c of childrenOf(s)) for (const q of parentsOf(c)) if (q !== s) found.add(q);
    people
      .filter((p) => p.spouses.includes(s) || byId.get(s)!.spouses.includes(p.slug))
      .sort(inOrder)
      .forEach((p) => found.add(p.slug));
    found.delete(s);
    return [...found];
  };

  // Everyone is placed once. The line itself is claimed first, so that no side branch can
  // swallow part of it.
  const placed = new Set<string>(line);
  const claim = (slugs: string[]) => {
    const free = [...new Set(slugs)].filter((s) => !placed.has(s));
    free.forEach((s) => placed.add(s));
    return free;
  };

  const twig = (slug: string): Twig => {
    placed.add(slug);
    const partners = claim(partnersOf(slug));
    const kids = claim([slug, ...partners].flatMap(childrenOf));
    return { slug, partners, children: kids.map(twig) };
  };

  /** The families of someone's furthest recorded ancestors, ending where they themselves join. */
  const forebears = (slug: string): Twig[] => {
    const tops: string[] = [];
    const seen = new Set<string>();
    const climb = (s: string) => {
      if (seen.has(s)) return;
      seen.add(s);
      const up = parentsOf(s);
      if (up.length) up.forEach(climb);
      else tops.push(s);
    };
    parentsOf(slug).forEach(climb);
    // Furthest back first: a parent with no forebears of their own is then drawn beside the
    // partner who has some, instead of heading a second branch.
    return tops
      .sort((a, b) => inOrder(byId.get(a)!, byId.get(b)!))
      .flatMap((s) => (placed.has(s) ? [] : [twig(s)]));
  };

  const step = (slug: string): Step => {
    const partners = claim(partnersOf(slug));
    const married = partners.map((p) => ({
      slug: p,
      others: claim(partnersOf(p)),
      forebears: forebears(p),
    }));
    const offLine = claim([slug, ...partners].flatMap(childrenOf)).map(twig);
    const here = new Set([slug, ...partners]);
    const kin = Object.entries(anchors)
      .filter(([s, of]) => has(s) && here.has(of))
      .flatMap(([s, of]) => claim([s]).map((k) => ({ slug: k, of })));
    return { slug, partners: married, offLine, kin };
  };

  const steps: Step[] = [];
  let arms: Step[] = [];
  let next = people
    .filter((p) => line.has(p.slug) && !parentsOf(p.slug).some((q) => line.has(q)))
    .sort(inOrder)
    .map((p) => p.slug)
    .slice(0, 1);
  while (next.length === 1) {
    const [slug] = next;
    steps.push(step(slug));
    next = childrenOf(slug).filter((c) => line.has(c));
  }
  if (next.length > 1) arms = next.map(step);

  // Whoever is left has no recorded link to anybody drawn so far. They go beside the nearest
  // generation, where the wide tree puts them too.
  const all = [...steps, ...arms];
  const gen = (s: string) => byId.get(s)!.generation;
  for (const p of [...people].sort(inOrder)) {
    if (placed.has(p.slug) || !all.length) continue;
    const near = all.reduce((a, b) =>
      Math.abs(gen(b.slug) - p.generation) < Math.abs(gen(a.slug) - p.generation) ? b : a
    );
    // As a twig, so that anyone joined only to them comes too.
    const t = twig(p.slug);
    near.kin.push(...twigMembers(t).map((slug) => ({ slug })));
  }

  return { steps, arms };
}
