/**
 * WEALTH — what each generation was worth, in the money of its own day and in today's.
 *
 * Kept as code rather than frontmatter so the figures, their ranges and their arithmetic live
 * in one place and deploy with the site. Each person's entry is a list of holdings; a holding
 * is either `recorded` (a figure printed in a document: a probate calendar, a will, a deed) or
 * `estimate` (our reckoning, always given as a low–high range with the reasoning beside it).
 *
 * Two cautions travel with every figure and are shown on the page:
 *
 *   1. What the probate value covers changed. Before 1898 the calendar gave PERSONAL estate
 *      only, so land is missing. From 1898 unsettled land is included, but SETTLED land (held
 *      in trust for a line of heirs, like the Brancaster Hall estate) is still left out.
 *      (FamilySearch, "Probate Fees and Valuations in England and Wales".)
 *   2. "Today" means prices: what the sum would buy in shops now (UK consumer price index,
 *      as published by officialdata.org). Measured against average earnings, or against the
 *      size of the economy, nineteenth-century sums come out five to fifteen times larger,
 *      which is closer to how rich a person looked to their neighbours.
 */

/** Price multipliers to today's money, read from officialdata.org's UK CPI calculator. */
export const PRICE_INDEX: Record<number, number> = {
  1793: 188,
  1805: 112,
  1835: 140,
  1854: 144,
  1862: 158,
  1872: 154,
  1883: 158,
  1887: 171,
  1892: 162,
  1907: 156,
  1911: 150,
  1919: 67,
  1922: 74,
  1923: 78.5,
  1941: 65,
  1944: 57.6,
  1966: 24,
  1974: 13.5,
  2017: 1.37,
  2019: 1.3,
};

export const METHOD_SOURCES: WealthLink[] = [
  {
    label: 'officialdata.org, UK inflation calculator (CPI)',
    url: 'https://www.officialdata.org/UK-inflation',
  },
  {
    label: 'FamilySearch, Probate Fees and Valuations in England and Wales',
    url: 'https://www.familysearch.org/en/wiki/Probate_Fees_and_Valuations_in_England_and_Wales',
  },
];

export interface WealthLink {
  label: string;
  url: string;
}

export interface Holding {
  /** What it is, in a few words. */
  what: string;
  /** Year the value applies to; the price conversion uses this year. */
  year: number;
  /** A figure printed in a document, or our estimate. */
  kind: 'recorded' | 'estimate';
  /** Recorded value, or the low end of an estimate, in pounds of the day. */
  low: number;
  /** High end of an estimate. Omitted for a recorded figure. */
  high?: number;
  /** Prefix for a ceiling, e.g. the pre-1881 calendar's "under £8,000". */
  under?: boolean;
  /** How the figure was reached, or what it leaves out. One or two sentences. */
  basis: string;
  /** Site source slugs (the `sources` collection in D1). */
  sources?: string[];
  /** Outside references for the estimate's reasoning. */
  links?: WealthLink[];
}

export interface WealthEntry {
  /** The headline: our reading of the whole, in one or two sentences. */
  verdict: string;
  /** Total wealth at the reference year, as a range, where we can reasonably give one. */
  total?: { year: number; low: number; high: number };
  holdings: Holding[];
}

const LAND_SALES_1918_21: WealthLink = {
  label:
    'Beckett and Turner, "End of the Old Order?", Agricultural History Review 55 (2007): 1.15M acres sold for £31.35M, 1918–21',
  url: 'https://www.bahs.org.uk/AGHR/ARTICLES/55_206BeckettandTurner.pdf',
};

const WHITES_1883: WealthLink = {
  label: "White's Directory 1883, Brancaster: 3,669 acres incl. 1,207 of salt marsh; rateable value £4,772",
  url: 'https://www.genuki.org.uk/big/eng/NFK/Brancaster/White1883',
};

export const WEALTH: Record<string, WealthEntry> = {
  'law-simms': {
    verdict:
      'The £2,000 loan was not his fortune but one piece of it. A careful lender in 1805 did not put everything he had into a single mortgage, and by then he had already bought Brancaster Hall and its manor. A total of £5,000 to £20,000 is the most defensible range, which made him one of the richest men on that stretch of coast not born into a landed family. Measured against what working men earned, as the earlier £2.5M figure for the loan was, the total comes to something like £6M to £25M.',
    total: { year: 1805, low: 5000, high: 20000 },
    holdings: [
      {
        what: 'Mortgage loan to Marquis Townshend and the Earl of Leicester',
        year: 1805,
        kind: 'recorded',
        low: 2000,
        basis:
          'Secured on manors and farms in Norfolk and four other counties. At the usual 5 per cent it paid £100 a year, about twice an excise officer’s salary, for doing nothing. Lending to the two greatest landowners in the county also bought him their goodwill.',
        sources: ['eton-ecr-53-054', 'burns-ainslie-1789'],
      },
      {
        what: 'Brancaster Hall and the lordship of the manor',
        year: 1805,
        kind: 'estimate',
        low: 2000,
        high: 12000,
        basis:
          'Bought in 1792 or 1793 and the house rebuilt. How much land came with it is not recorded. The lordship alone (wreck, quit-rents, court fees) might fetch a few hundred pounds; with a home farm of a few hundred acres of this light coastal land at £8 to £15 an acre, the whole would cost several thousand. The deed or the land tax returns would settle it.',
        sources: ['jennifer-correspondence-2026', 'sr-letter'],
        links: [WHITES_1883],
      },
      {
        what: 'Other loans, stock and the Brancaster warehouse',
        year: 1805,
        kind: 'estimate',
        low: 1000,
        high: 6000,
        basis:
          'Inferred, not found. A man able to spare £2,000 for one mortgage normally had money out in several places. "Mr. Simms’ Warehouse, Brancaster" was selling wreck goods in 1833.',
        sources: ['brancaster-judge'],
      },
    ],
  },

  'joseph-newman-reeve': {
    verdict:
      'Comfortable rather than rich in his own right. His personal estate was under £8,000, and the Hall and manor were his wife’s family’s, not his. The freehold in St Augustine’s, Norwich, that came to him from the Sheriff was sold in 1847 for a price not recorded. The grocer married well above his own means.',
    holdings: [
      {
        what: 'Personal estate at death',
        year: 1862,
        kind: 'recorded',
        under: true,
        low: 8000,
        basis:
          'Before 1881 the calendar gave only the ceiling of a tax band, and only personal property: no land.',
        sources: ['probate-calendar'],
      },
      {
        what: 'Gold found at the Hall by the Bow Street officer',
        year: 1834,
        kind: 'estimate',
        low: 200,
        high: 900,
        basis:
          '"Several hundred pounds in gold", said in court to be a present to the children. Kept at home in coin, which says something about the household’s cash.',
        sources: ['brancaster-verdict'],
      },
    ],
  },

  'mary-law-simms': {
    verdict:
      'Inherited the Hall from her father. Her personal estate in 1872, under £7,000, leaves the house and land out entirely.',
    holdings: [
      {
        what: 'Personal estate at death',
        year: 1872,
        kind: 'recorded',
        under: true,
        low: 7000,
        basis: 'Personal property only, as a tax-band ceiling; the Hall and manor are not in it.',
        sources: ['probate-calendar'],
      },
    ],
  },

  'martin-dodman': {
    verdict:
      'Worth roughly £25,000 to £40,000 at his death, on the same order as the Reeves at the Hall and probably more liquid. £11,000 went out in cash legacies alone under the will and codicil, the land and buildings on top went to his son Martin, and the residue, steamboats included, was split a quarter to his first family and three quarters to his second.',
    total: { year: 1854, low: 25000, high: 40000 },
    holdings: [
      {
        what: 'Cash legacies in the will',
        year: 1854,
        kind: 'recorded',
        low: 11000,
        basis:
          'As changed by the codicil of April 1854: £1,500 to Eliza, £2,000 each to John (in trust) and Alfred, £1,000 each to five daughters and £500 to Maria, who had had £500 on her marriage. The 1852 will had given £9,000.',
        sources: ['dodman-records'],
      },
      {
        what: 'Titchwell farm, freehold',
        year: 1854,
        kind: 'estimate',
        low: 8000,
        high: 12000,
        basis:
          'He farmed 300 acres there in 1851. Norfolk farmland in the 1850s typically sold for about £25 to £40 an acre.',
        sources: ['dodman-records'],
      },
      {
        what: 'Brancaster Staithe maltings, granaries, house and nine cottages; Thornham coal warehouse',
        year: 1854,
        kind: 'estimate',
        low: 4000,
        high: 9000,
        basis:
          'Two maltings and their granaries were the valuable part, perhaps £1,000 to £3,000 each with the house; cottages fetched under £100 apiece.',
        sources: ['dodman-records'],
      },
      {
        what: 'Farm stock and working capital on about 650 acres',
        year: 1854,
        kind: 'estimate',
        low: 4000,
        high: 9000,
        basis:
          'A tenant needed something like £6 to £10 an acre in stock, implements and seed; he worked his own 300 acres and a leased 350 at Thornham.',
        sources: ['dodman-records'],
      },
    ],
  },

  'henry-adolphus-focking': {
    verdict:
      'A London banker of real substance. Because the 1883 figure is personal estate only, any land he held is extra.',
    holdings: [
      {
        what: 'Personal estate at death',
        year: 1883,
        kind: 'recorded',
        low: 52250,
        basis: 'Gross personal estate before debts; land not included before 1898.',
        sources: ['probate-calendar'],
      },
    ],
  },

  'ann-focking': {
    verdict:
      'The largest single sum in the record, and it reached the Reeves through her niece Josephine, not through anyone named Reeve.',
    holdings: [
      {
        what: 'Estate at death',
        year: 1907,
        kind: 'recorded',
        low: 71584,
        basis:
          'By 1907 the figure includes unsettled land. She had grown her husband’s £52,250 by a third in 24 years as a widow.',
        sources: ['probate-calendar'],
      },
    ],
  },

  'simms-reeve': {
    verdict:
      'The probate figure of £56,311 is only half the picture. The Brancaster Hall estate was settled land, held for the next life tenant, so it is not in the probate value at all. With it he was worth something like £115,000 to £160,000.',
    total: { year: 1919, low: 115000, high: 160000 },
    holdings: [
      {
        what: 'Estate at death, excluding settled land',
        year: 1919,
        kind: 'recorded',
        low: 56311,
        basis: 'Probate granted January 1920.',
        sources: ['probate-calendar'],
      },
      {
        what: 'Brancaster Hall estate, about 4,400 acres (settled)',
        year: 1922,
        kind: 'estimate',
        low: 60000,
        high: 100000,
        basis:
          'Put up for auction in about fifty lots in October 1922. Estates sold in 1918–21 fetched about £27 an acre on average, but prices fell sharply in 1921–22 and much of this land was light soil and salt marsh worth a few pounds an acre. Say £15 to £25 an acre for the farmland, plus the Hall and cottages.',
        sources: ['country-life-1922', 'whites-1883-brancaster'],
        links: [LAND_SALES_1918_21, WHITES_1883],
      },
    ],
  },

  'edmund-reeve-doctor': {
    verdict: 'A country surgeon’s estate: respectable, and a fraction of what his son married into.',
    holdings: [
      {
        what: 'Personal estate at death',
        year: 1892,
        kind: 'recorded',
        low: 4581,
        basis: 'Personal property only (before 1898).',
        sources: ['probate-calendar'],
      },
    ],
  },

  'edmund-reeve-solicitor': {
    verdict:
      'He married money. In 1889 his father, a country surgeon, was worth about £4,600; his bride was the ward and heir of a banker’s widow worth over £50,000. On wealth the Dodman side was by far the stronger, and it was the Dodman money, not the Reeve name, that put him in a 21-room house with six servants.',
    holdings: [
      {
        what: 'Estate at death',
        year: 1944,
        kind: 'recorded',
        low: 29773,
        basis:
          'Includes unsettled land. Less than he received from Josephine and his share of Ann Focking’s estate together; some of it seems to have gone to Adolphus in his lifetime.',
        sources: ['probate-calendar'],
      },
      {
        what: 'Household at The Grange, Old Catton',
        year: 1911,
        kind: 'estimate',
        low: 1500,
        high: 3000,
        basis:
          'An annual income, not a capital sum. Five maids and a footman in a 21-room house in 1911 needed an income in this range.',
        sources: ['census-1911-old-catton'],
      },
    ],
  },

  'josephine-mceneny': {
    verdict:
      'Left her husband about £20,000, roughly £1.6M in today’s prices (the family’s own figure was £1.1M).',
    holdings: [
      {
        what: 'Estate at death',
        year: 1923,
        kind: 'recorded',
        low: 20294,
        basis: 'Sworn first at £14,949, then resworn at £20,294.',
        sources: ['probate-calendar'],
      },
    ],
  },

  'adolphus-reeve': {
    verdict:
      'Rich on paper at his death; by then, on his son’s account, the cash was gone. The figure may be mostly property, debts aside.',
    holdings: [
      {
        what: 'Estate at death',
        year: 1941,
        kind: 'recorded',
        low: 21248,
        basis: 'Gross, before debts. Died October 1941; probate March 1942.',
        sources: ['probate-1942-ae-reeve'],
      },
    ],
  },

  'muriel-reeve': {
    verdict: 'Edmund’s residue passed through her, and some of it on to John and Peter.',
    holdings: [
      {
        what: 'Estate at death',
        year: 1966,
        kind: 'recorded',
        low: 22251,
        basis: 'Probate Norwich, June 1966.',
        sources: ['probate-calendar'],
      },
    ],
  },

  'mary-durell-barnes': {
    verdict: 'The end of the line of money: under £5,000, after the last of the Titchwell land had been sold.',
    holdings: [
      {
        what: 'Estate at death',
        year: 1974,
        kind: 'recorded',
        low: 4787,
        basis: 'Probate Ipswich, February 1975.',
        sources: ['probate-calendar'],
      },
    ],
  },
  'john-reeve': {
    verdict:
      'Worth something like £850,000 to £1.05 million when he died in 2017, nearly all of it the Old Rectory: roughly £1.2M to £1.4M in today’s prices. Measured in prices, that is about what his grandfather Adolphus left in 1941, and the mathematician rebuilt it from a salary, one generation after his mother died with under £5,000. The figure is our estimate; the grant of probate carries the sworn value.',
    total: { year: 2017, low: 850000, high: 1050000 },
    holdings: [
      {
        what: 'The Old Rectory, Reepham: seven bedrooms, about 8.8 acres',
        year: 2017,
        kind: 'estimate',
        low: 800000,
        high: 850000,
        basis:
          'Sold in October 2019 for £890,000, unrenovated. House prices in Broadland rose 7.5 per cent between February 2017 and October 2019, which puts the house at about £830,000 on the day he died. He had owned it since 1967, long before his second marriage; if he later put it into joint names with Susan, half was hers and his estate was smaller by that much.',
        sources: ['old-rectory-reepham'],
        links: [
          {
            label: 'UK House Price Index, Broadland, February 2017 to October 2019',
            url: 'https://landregistry.data.gov.uk/app/ukhpi/browse?from=2017-02-01&location=http%3A%2F%2Flandregistry.data.gov.uk%2Fid%2Fregion%2Fbroadland&to=2019-10-01&lang=en',
          },
        ],
      },
      {
        what: 'Savings, investments and contents',
        year: 2017,
        kind: 'estimate',
        low: 50000,
        high: 200000,
        basis:
          'Not recorded; inferred. A university teacher for 33 years, retired since 1988, lived largely on a pension that died with him, so the cash left over is likely to be modest beside the house. The grant of probate (number 5142121) gives the true gross and net figures.',
        sources: ['probate-index-2017-2019', 'lms-obituary-2017'],
      },
    ],
  },
};

/** Price multiplier for a year, interpolating between the nearest recorded years. */
export function priceMultiplier(year: number): number {
  if (PRICE_INDEX[year]) return PRICE_INDEX[year];
  const years = Object.keys(PRICE_INDEX).map(Number).sort((a, b) => a - b);
  const before = years.filter((y) => y < year).pop();
  const after = years.find((y) => y > year);
  if (before === undefined) return PRICE_INDEX[after!];
  if (after === undefined) return PRICE_INDEX[before];
  const t = (year - before) / (after - before);
  return PRICE_INDEX[before] + t * (PRICE_INDEX[after] - PRICE_INDEX[before]);
}

/** £ of the day, e.g. "£71,584". */
export function formatThen(n: number): string {
  return `£${Math.round(n).toLocaleString('en-GB')}`;
}

/** Today's money, rounded for honesty: "£11M", "£1.6M", "£650k". */
export function formatToday(n: number): string {
  if (n >= 10_000_000) return `£${Math.round(n / 1_000_000)}M`;
  if (n >= 1_000_000) return `£${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 100_000) return `£${Math.round(n / 10_000) * 10}k`;
  return `£${Math.round(n / 1_000)}k`;
}

export function today(amount: number, year: number): number {
  return amount * priceMultiplier(year);
}
