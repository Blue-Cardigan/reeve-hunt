# Person-description style guide

Every biography on this site follows this document. It exists so that thirty entries written
over weeks read as though one person wrote them in an afternoon.

---

## 1. What this site is

A factual family record, written to be read. The narrative fiction from the D60 puzzle hunt is
**not carried over** — anything the hunt's record labelled INVENTED stays out. What survives is
what a source says.

The site is descendant-facing. Assume the reader is a Reeve who has never heard of any of this,
is reading on a phone, and will stop if the first sentence is boring.

---

## 2. Voice

**Warm family storyteller.** Same facts a county history would print, told the way a
well-informed relative tells them across a kitchen table.

In practice:

- **Lead with the person, not the paperwork.** Not *"Law Simms was born at or near Romney,
  Kent."* Instead: *"He arrives in the record as an orphan and a nuisance."*
- **Short sentences carry the weight.** When a fact is grim or funny, let it land on its own.
  *"He did not buy it."* *"All inside drowned."*
- **Parenthetical asides are allowed, sparingly** — one or two per biography, no more. They are
  where the warmth lives: *"at seventy-two, which tells you something."*
- **Use "he" / "she" / "they" as the record establishes.** Where a person's own preference is
  unknowable, use they/them rather than guessing.
- **Never address the reader as "you."** Second person turns a record into a tour.
- **No rhetorical questions.** The sources ask real ones; don't manufacture more.
- **No throat-clearing.** Delete any opening clause of the form *"It is worth noting that…"*,
  *"Interestingly…"*, *"Perhaps the most remarkable thing about…"*.

### State the fact; do not state the conclusion

The single most common failure in drafting these entries was writing a good fact and then adding
a sentence telling the reader what it meant. **Cut the second sentence.** The reader is the
family; they can draw it themselves, and the drawn conclusion is what makes prose sound like
copywriting.

| Cut | Keep |
|---|---|
| "Everything he did afterwards looks like a man building a respectability that could not be argued with." | "He became a QC, a JP, Lord of the Manor and High Sheriff of Norfolk." |
| "The ring is innocent. The man may not have been." | "The crest was in use a decade before the wreck." |
| "There is a symmetry there worth noticing…" | *(nothing — the two facts are already adjacent)* |
| "It is a better joke than a clean cousinhood would have been." | "The link runs through the first wife of the ancestor's father." |
| "…and none of it was arranged." | "Four threads of this family run through one parish." |

Irony, coincidence and pattern are allowed to **exist** on the page. They are not allowed to be
pointed at.

### Banned constructions

| Don't write | Because |
|---|---|
| "a fascinating figure" | Show it, don't assert it |
| "little is known about…" as an opener | Start with what *is* known; put the gap at the end |
| "sadly", "tragically", "remarkably" | The facts do this work themselves |
| "would go on to" | Just say what happened |
| "in an era when…" | Give the specific context instead of gesturing at it |
| Rhetorical triples ("the orphan, the officer, the builder") | It reads as copy, not record |

---

## 3. Length and shape

**300–400 words** for anyone with a biography. This is a ceiling as much as a target — if a
person's record supports only 150 words, write 150 and stop. Padding is worse than brevity.

The shape, in order:

1. **The hook** — one or two sentences that make this person distinct from the other twenty-nine.
   Usually the oddest verified fact.
2. **The life** — birth, place, work, marriage, death, in whatever order reads best. Not a
   chronological march unless chronology is the point.
3. **The context** — one paragraph, and only what this person's life is unintelligible without.
   The Excise rotated officers between districts; union doctors bought drugs out of their own
   pockets; there was no statutory Receiver of Wreck before the 1840s. Each of these earns its
   place because it changes how you read the man. Generic period colour does not.
4. **The gap or the doubt** — end on what the record does not settle, where there is something.
   Do not resolve it with speculation.

Minor kin — people who appear on the tree because they married in or died out — get **80–150
words** and skip step 3.

---

## 4. Certainty: the three labels

The source record uses three labels and this site keeps them. **Every factual claim must be
placeable in one of these**, and the certainty must be legible in the prose itself, not only in
the citation.

- **Verified** — checked against the source text. Write it as plain statement of fact.
  > *He was shot on 28 February 1786, a mile out of Burnham.*

- **Reported** — in a secondary source or the family's own papers, not independently confirmed.
  Attribute it in the sentence.
  > *Per Simms Reeve's own account, he was born at or near Romney, Kent.*
  > *Family tradition holds that they gambled it away.*

- **Unproved / inference** — the record does not establish it. Say so, and say what would settle
  it.
  > *No source we hold states his relationship to the main line.*
  > *A 300-acre farm on that coast at that date is at least as likely to have been funded by the
  > trade as by the harvest. Nothing proves it.*

**Never launder a reported fact into a verified one by dropping the attribution.** This is the
single most important rule on the page. The whole point of the family's own story — two myths
carried for generations and settled by paperwork — is that the difference matters.

### Where the record is silent

Say so, in one clause, and move on. *"No dates are recorded for him."* Do not estimate, do not
write "presumably", do not fill a gap with a plausible-sounding sentence. A gap is a finding.

---

## 5. Citations

Every non-obvious claim carries an in-text citation marker. First tap opens a tooltip with the
source; second tap navigates to the source page, which holds the scan or the external link.

- Cite at the **end of the clause the source supports**, not at the end of the paragraph.
- Reuse source IDs; do not create a near-duplicate source for the same document.
- A direct quotation always carries a citation. So does any number, date, or sum of money.
- Where a claim rests on family papers only, the source entry itself says so — the tooltip is
  where "this is the family's own account" gets stated in full.

Syntax in the markdown body:

```md
He was shot on 28 February 1786, a mile out of Burnham[^raven-annals].
```

---

## 6. Cross-references

The tree is the backbone; the prose is the connective tissue. Link generously.

- **Link a person the first time they are named in a given biography**, then not again.
- Link to **things and places** on the same rule — Brancaster Hall, the crest, the *Earl of
  Wemyss*, Titchwell.
- **Name the relationship when you link.** Not *"his brother [[simms-reeve]]"* but
  *"his elder brother [[simms-reeve|Simms Reeve]]"* — the reader should not have to open the
  link to know who they are looking at.
- Do not link within the hook sentence. Let the first line be read, not navigated.

Syntax:

```md
his elder brother [[simms-reeve|Simms Reeve]] took the hall and the name
```

---

## 7. Names

The family reuses four given names across two centuries and the sources conflate them
constantly. **Disambiguate on every mention where confusion is possible.**

| Write | Never write |
|---|---|
| Edmund Reeve, the Reepham doctor | Edmund Reeve |
| Edmund Reeve, the solicitor | Edmund Reeve |
| Edmund Reeve, Sheriff of Norwich | the Sheriff |
| Simms Reeve QC | Reeve |

On first mention in any biography, give the full name and the distinguishing trade. Afterwards,
a short form is fine as long as only one person in that biography could be meant.

Women keep their own names as the head of their entry — **Josephine McEneny**, not *Mrs Edmund
Reeve* — with the married name given in the body.

---

## 8. Sensitive material

The unflattering facts stay in, stated plainly and without relish.

- **The 1833 wreck.** Report the sworn testimony as testimony, and the acquittal as an acquittal.
  An acquittal is a finding about the evidence, not about the man; no sentence may imply the
  court settled the question. The alleged cutting of fingers is **not supported by the
  testimony** and must be described as unsupported wherever it is mentioned.
- **Deaths.** State cause where the record gives it. Do not dwell on method or physical detail
  beyond the one clause that carries the fact.
- **The lost money.** "Family tradition" is the attribution and it stays attached.
- **Living people** get names and relationships on the tree, and no biography.

---

## 9. Numbers, dates, money

- Dates in full on first use in a biography: **28 February 1786**. Bare years thereafter.
- Spell out numbers under ten in prose; figures for ages, sums, distances, and anything in a
  table.
- Money keeps its original figure first, with the modern conversion attributed:
  *"about £1.4M in present-day money, by the family's own reckoning."*
- Never convert a sum silently. The conversion is somebody's estimate and is labelled as one.

---

## 10. The per-ancestor widget

Each of the eight direct male-line ancestors gets one bespoke component, placed after the hook
and before the context paragraph.

Rules:

- **It must teach the one thing that makes the person memorable**, and that thing must be
  verified. Marryat's flag-code substitution. The Reeve tetrahedron's volume growing while its
  lattice count does not. The 1275 rule that a wreck was not a wreck if a man, a dog or a cat
  came out alive.
- **It works without JavaScript** or degrades to a static, legible diagram.
- **It is not decorative.** If it can be replaced by a sentence with no loss, it should be.
- **No sound, no autoplay, no motion on load.** Interaction is opt-in.
- It carries the same citation apparatus as the prose.

---

## 11. Checklist before a biography is done

- [ ] Opens on a specific fact, not a summary
- [ ] Under 400 words
- [ ] Every claim placeable as verified / reported / unproved, and the prose shows which
- [ ] Reported claims still carry their attribution
- [ ] Every date, number and quotation cited
- [ ] Each person, place and thing linked on first mention, with the relationship named
- [ ] Reused given names disambiguated on first mention
- [ ] Ends on the gap or the doubt, where there is one
- [ ] No banned constructions
- [ ] Reads aloud without stumbling
