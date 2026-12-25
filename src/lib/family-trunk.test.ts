import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrunk, twigMembers, type Step, type TrunkPerson } from './family-trunk.ts';

const person = (slug: string, generation: number, rest: Partial<TrunkPerson> = {}): TrunkPerson => ({
  slug,
  generation,
  spouses: [],
  birthOrder: 0,
  ...rest,
});

const members = (s: Step) => [
  s.slug,
  ...s.partners.flatMap((p) => [p.slug, ...p.others, ...p.forebears.flatMap(twigMembers)]),
  ...s.offLine.flatMap(twigMembers),
  ...s.kin.map((k) => k.slug),
];

const people = [
  person('top', 4),
  person('heir', 3, { father: 'top', birthOrder: 2 }),
  person('sister', 3, { father: 'top', birthOrder: 1 }),
  person('nephew', 2, { mother: 'sister' }),
  person('nephews-wife', 2, { spouses: ['nephew'] }),
  person('wife', 3, { father: 'wifes-father', mother: 'wifes-mother' }),
  person('wifes-father', 4),
  person('wifes-mother', 4, { father: 'wifes-grandfather' }),
  person('wifes-grandfather', 5),
  person('wifes-brother', 3, { father: 'wifes-father' }),
  person('wifes-second-husband', 3, { spouses: ['wife'] }),
  person('one', 1, { father: 'heir', mother: 'wife', birthOrder: 1 }),
  person('two', 1, { father: 'heir', mother: 'wife', birthOrder: 2 }),
  person('child', 0, { father: 'one' }),
  person('cousin-by-letter', 3),
  person('nobody-knows', 2),
];
const trunk = buildTrunk(people, {
  line: new Set(['top', 'heir', 'one', 'two']),
  anchors: { 'cousin-by-letter': 'wife' },
});
const all = [...trunk.steps, ...trunk.arms];

test('everyone appears exactly once', () => {
  assert.deepEqual(all.flatMap(members).sort(), people.map((p) => p.slug).sort());
});

test('the line runs down and divides', () => {
  assert.deepEqual(trunk.steps.map((s) => s.slug), ['top', 'heir']);
  assert.deepEqual(trunk.arms.map((s) => s.slug), ['one', 'two']);
});

test('side branches hang where they belong', () => {
  const [top, heir] = trunk.steps;
  assert.deepEqual(top.offLine.flatMap(twigMembers), ['sister', 'nephew', 'nephews-wife']);
  const [wife] = heir.partners;
  assert.deepEqual(wife.others, ['wifes-second-husband']);
  assert.deepEqual(wife.forebears.flatMap(twigMembers), [
    'wifes-grandfather', 'wifes-mother', 'wifes-father', 'wifes-brother',
  ]);
  assert.deepEqual(heir.kin[0], { slug: 'cousin-by-letter', of: 'wife' });
});
