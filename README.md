# The Reeves

A sourced factual record of the Reeve family of north Norfolk. An Astro site on a Cloudflare
Worker; no runtime JavaScript beyond the citation tooltips, the editor and the per-ancestor
widgets.

## Where things live

Code and content are kept apart, the way Wikipedia keeps the MediaWiki software apart from its
article database and from Wikimedia Commons.

| What | Where | How to change it |
|---|---|---|
| The code | this repository | pull requests |
| Page text: people, things, places, sources | the live D1 database (`content` table), the master copy. Every save keeps the previous version in `content_versions`. | the editor at `/edit/…`, or `npm run content:put` |
| Record scans, PDFs, photographs | the R2 bucket `reeve-family-tree-media`, served at `/sources/…` and `/portraits/…` | `npm run media:put` |
| Database backups | the private R2 bucket `reeve-family-tree-backups`, under `d1/` | `npm run db:backup` |

Deploying ships code only. Nothing in a deploy writes to the content table, so an edit made in
the browser can't be overwritten by an older copy in git. Back up before any change to
production (`npm run db:backup`); D1's Time Travel also keeps 30 days of point-in-time restores.

To work on content offline, `npm run content:export` writes the whole table as markdown into
`content-snapshot/` (gitignored). Edit a file there and send it back with
`npm run content:put -- content-snapshot/people/john-reeve.md`. The put validates every entry
and saves the rows it replaces to `backups/` first.

For local development, `npm run db:pull` copies the live content into the local database.
Scans are not copied, so they 404 locally unless you put them in the local bucket
(`npx wrangler r2 object put reeve-family-tree-media/<key> --file <f> --local`).

```bash
npm install && npm run dev
```

## How it is put together

| Path | What it holds |
|---|---|
| D1 `people` | One entry per person. Frontmatter carries the pedigree links. |
| D1 `things` | Objects, institutions, events and ideas — the crest, the wreck, the tetrahedra. |
| D1 `places` | Brancaster, Titchwell, Reepham, Norwich, Burnham. |
| D1 `sources` | The citation register. Every `[^slug]` in prose resolves to one of these. |
| `src/lib/schemas.ts` | The schema every entry is validated against, in the editor and the scripts. |
| `src/components/widgets/` | One panel per person, each teaching one thing about them; most are minigames. Registered in `Widget.astro`. Games that save scores are listed in `src/data/games.ts`; scores live in the D1 `game_scores` table behind `/api/scores`. |
| R2 `sources/` | Scans and PDFs, served at `/sources/…` as citation targets and embedded inline. |
| R2 `portraits/` | Family photographs and portraits set into a biography's prose, served at `/portraits/…`, beyond the one `portrait` a person page carries in its masthead. Note the licence in the caption for anything not from the family's own prints. |
| `reference/` | The upstream D60 puzzle-hunt record this was built from, kept for provenance; `reference/replicas/` holds modern replicas of the scanned documents and `reference/transcripts/` the December 2026 research notes. The scans themselves are in the R2 media bucket. |
| `docs/history-digest.md` | Dense, labelled digest of the whole history for passing to other models. Update it when content changes. |

Prose follows the `deslop` skill (`~/.claude/skills/deslop`). No em dashes, no tricolons on
autopilot, no dramatic fragments, no rhetorical questions answered on the spot. Say the fact and
stop.

## Writing prose

Three custom remark plugins (`plugins/`) handle the notation:

```md
his elder brother [[simms-reeve|Simms Reeve]] took the hall     ← cross-reference
He was shot on 28 February 1786[^raven-annals].                  ← citation
```

- **Cross-references** resolve against filenames across the three content collections. An
  unresolved link renders visibly broken and logs a build warning rather than disappearing.
- **Citations** become numbered markers. First tap opens a tooltip with the source and whether
  anyone has checked it; second tap goes to the source page. Without JavaScript the first tap
  navigates.

- **Record images** set a scan into the prose, with its typed transcription beneath. An image
  alone in its paragraph becomes a figure with the alt text as its caption (citations work
  there); a blockquote straight after it becomes the transcription, line for line as typed:

  ```md
  ![Her baptism at Thornham, 23 July 1820[^dodman-records]](/sources/dodman/bap-ann.jpg)

  > July 23. Ann, born 11 July. Martin & Sarah late Wilson Dodman.
  ```

  Each record gets an id from its caption, so it can be linked to directly
  (`/people/martin-dodman#the-titchwell-burial-register-1854-no-109`), as can every `##` and
  `###` heading; hovering either shows a link icon that copies the link. On person, place and thing
  pages the record floats into the right-hand image column beside its passage, unless its
  transcription is a table.

  Upload the image to the media bucket under `sources/`, cropped to the entry
  (`npm run media:put -- bap-ann.jpg sources/dodman/bap-ann.jpg`). Only record images belong
  there: the bucket is served publicly, so no correspondence.


## Biography structure

Person pages with a real life to tell (not `kinship: living`) follow the same shape:

1. **Opening hook** — one or two sentences, no heading, that earn the reader's attention before the
   chronology starts.
2. **Chronological narrative** — birth, upbringing, career, told in order. Break it into `##`
   sections only when a person has distinct phases worth naming (e.g. `## The tetrahedra`,
   `## King's College`); a short life stays as a single block.
3. **Family** — marriage, children, and later life, usually its own `## Family` section so the
   biographical narrative isn't interrupted by pedigree bookkeeping.
4. **Closing line** — a short sentence connecting to a sibling or the next generation, where one
   exists.
5. **`---` then `**Open.**`** — one paragraph naming what remains unproven and, where possible,
   what record would settle it. Every biography ends here, even a thin one.

If a person's life connects to a bigger subject that already has its own `things/` or `places/`
page (an invention, an institution, an event), summarize it in a paragraph or two and link out with
a `[[wiki-link]]` rather than duplicating the deep-dive on the person page. The `things`/`places`
page carries the full account; the person page carries what it means for *their* life.

## The three labels

Every claim is `verified` (checked against the source text), `reported` (secondary, or the
family's own papers) or `unproved` (the record does not establish it). The distinction is carried
in the prose itself, not only in the citation, and a reported fact must never lose its
attribution.

Original documents outrank recollection. Where a record in hand and a family account disagree
(including Jennifer Reeve's emails, which are often from memory of documents), the record leads and
the account is given as a variant.

People also carry a `placement` field: the certainty of their **position in the pedigree**,
which is a different question from how well documented their life is. Anything other than
`verified` requires a `placementNote` saying what would settle it; the schema enforces this.

## The tree

Generations are laid out as rows; the descent lines are drawn client-side by measuring where the
nodes actually landed, so the drawing cannot drift out of step with the data. Fathers get a solid
line, mothers a dashed one, which makes visible which side of a marriage the record establishes.
Without JavaScript the rows still read as a pedigree, minus the joining lines.

Below 60rem wide the page shows a second arrangement of the same people
(`src/components/FamilyTrunk.astro`, `src/lib/family-trunk.ts`): the line of descent runs down the
screen, one generation a step, and the side branches fold out. Tapping a person opens a sheet with
their summary, a link to their page and links to their relatives, which move the tree to each one.
It is worked out from the same parent and spouse links, so new people need no extra work.

## What is deliberately absent

This grew out of a puzzle hunt that mixed real history with invented narrative. **None of the
invented material was carried over.** Living people appear on the tree as names, with no
biography, dates or photographs.

## Requesting edit access

Family members sent the link can ask for an account at `/request-access` (linked from the
sign-in page). Each request is stored in D1 and listed at the top of `/admin`, where
**Approve** creates the account and shows its temporary password, and the keeper is emailed
through [Resend](https://resend.com). Spam is kept out with a hidden honeypot field, a
minimum fill time, a per-IP hourly limit and one pending request per address.

The email needs three Worker secrets, kept out of this repository:

| Secret | Value |
| :--- | :--- |
| `RESEND_API_KEY` | A Resend API key with sending access |
| `ACCESS_REQUEST_TO` | The keeper's address (comma-separate for several) |
| `ACCESS_REQUEST_FROM` | A sender on a domain verified in Resend, e.g. `The Reeves <requests@reevehunt.com>` |

Set them with `npx wrangler secret put <NAME>`; for local development copy
`.dev.vars.example` to `.dev.vars`. Without them, requests are still stored and shown in
`/admin`, just not emailed. Apply `migrations/0003_access_requests.sql` with
`npm run db:migrate:remote` before deploying.

## Commands

| Command | Action |
| :--- | :--- |
| `npm run dev` | Dev server at `localhost:4321` |
| `npm run build` | Build to `./dist/` |
| `npm run preview` | Preview the build |
| `npm run deploy` | Build and deploy the Worker (code only, never content) |
| `npm run db:backup` | Dump the live database to `backups/` and the backups bucket |
| `npm run db:pull` | Copy live content into the local database |
| `npm run content:export` | Live content → `content-snapshot/*.md` |
| `npm run content:put -- <files>` | Validated `.md` entries → live database (add `--local` for local) |
| `npm run media:put -- <file-or-folder> <key>` | Upload scans or photos to the media bucket |
