import assert from 'node:assert/strict';
import { test } from 'node:test';
import { layoutPedigree, type PedigreePerson } from './pedigree-layout.ts';

const MAX = 9;
const person = (slug: string, generation: number, rest: Partial<PedigreePerson> = {}): PedigreePerson => ({
  slug,
  name: slug,
  generation,
  spouses: [],
  birthOrder: 0,
  ...rest,
});

/** Three brothers' families, one of them with a much-married daughter, and `extra` more cousins. */
function family(extra: number) {
  const people = [person('root', 2), person('wife', 2, { spouses: ['root'] })];
  for (const b of ['a', 'b', 'c']) {
    people.push(person(b, 1, { father: 'root', mother: 'wife' }), person(`${b}-wife`, 1, { spouses: [b] }));
    for (let i = 0; i < 3 + extra; i++)
      people.push(person(`${b}${i}`, 0, { father: b, mother: `${b}-wife`, birthOrder: i }));
  }
  for (let i = 0; i < 3; i++) people.push(person(`husband${i}`, 0, { spouses: ['a0'], birthOrder: i }));
  return people;
}

const lay = (people: PedigreePerson[], maxWidth?: number) => layoutPedigree(people, { tip: 'b0', maxWidth });

for (const extra of [0, 1, 2, 3])
  test(`stays inside the width with ${extra} more children in each family`, () => {
    const people = family(extra);
    const { x, rows, width } = lay(people, MAX);
    assert.ok(width <= MAX, `width ${width}`);
    assert.equal(rows.flatMap((r) => r.slugs).length, people.length);
    for (const { slugs } of rows)
      for (let i = 1; i < slugs.length; i++)
        assert.ok(x.get(slugs[i])! - x.get(slugs[i - 1])! >= 0.998, `${slugs[i - 1]} overlaps ${slugs[i]}`);
  });

test('partners and siblings stay on one line when a generation wraps', () => {
  const { rows } = lay(family(0), MAX);
  const lineOf = (s: string) => rows.findIndex((r) => r.slugs.includes(s));
  assert.ok(rows.filter((r) => r.generation === 0).length > 1);
  for (const s of ['a1', 'a2', 'husband0', 'husband1', 'husband2']) assert.equal(lineOf(s), lineOf('a0'));
});

test('a generation that fits is left on one line', () => {
  const { rows } = lay(family(0));
  assert.deepEqual(rows.map((r) => r.generation), [2, 1, 0]);
});
