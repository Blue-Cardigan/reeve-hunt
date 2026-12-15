# Portrait provenance

Research date: 15 December 2026. Only the portrait listed under “Saved image” is retained. A negative result means no identified, reusable portrait was established in this search; it does not establish that no portrait exists.

## Saved image

### frederick-marryat-dixon-bhc2851.jpg

- **Pixel size:** 1736 × 2000 pixels (width × height); JPEG; 1,726,352 bytes.
- **Sitter:** Captain Frederick Marryat (1792–1848), naval officer and novelist. Both the Commons description and the holding institution explicitly identify him.
- **Artist:** Edward Dixon, catalogued on Commons as “E. Dixon”; the [RMG catalogue](https://www.rmg.co.uk/collections/objects/rmgc-object-14324) identifies Edward Dixon and records his death in 1839. Photographer of the reproduction: not separately identified.
- **Date:** circa 1834–1839; exhibited at the Royal Academy in 1839.
- **Medium:** oil on canvas; digital photographic reproduction supplied as a JPEG thumbnail of the Commons TIFF.
- **Holding institution and accession:** National Maritime Museum, Royal Museums Greenwich, Greenwich, London; **BHC2851**.
- **Source URL the downloaded bytes came from:** [Commons API-selected thumbnail](https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/Captain_Frederick_Marryat%2C_1792-1848_RMG_BHC2851.tiff/lossy-page1-1920px-Captain_Frederick_Marryat%2C_1792-1848_RMG_BHC2851.tiff.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail).
- **Source page:** [Wikimedia Commons file page](https://commons.wikimedia.org/wiki/File:Captain_Frederick_Marryat,_1792-1848_RMG_BHC2851.tiff).
- **Institutional catalogue:** [Captain Frederick Marryat, 1792–1848](https://www.rmg.co.uk/collections/objects/rmgc-object-14324); original catalogue URL recorded by Commons: <http://collections.rmg.co.uk/collections/objects/14324>.
- **Public-domain basis:** Commons wikitext explicitly contains **`{{PD-Art|PD-old-100-expired}}`**. Its API fields `LicenseShortName` and `UsageTerms` both say **“Public domain”**. This is Commons' public-domain assessment of a faithful reproduction of a two-dimensional painting, with the historical work covered by `PD-old-100-expired`; it is not a Creative Commons licence granted by the museum. Dixon died in 1839, and the painting was exhibited in 1839. No RMG image-licensing permission is being claimed.
- **Credit line to use:** “Frederick Marryat, by Edward Dixon, c.1834–1839. National Maritime Museum, Greenwich, London, BHC2851. Public domain, via Wikimedia Commons. Resized.”
- **Processing:** API requested `iiurlwidth=2000` and `iiurlheight=2000`. Although the API reported 1736 × 2000, the returned bucketed thumbnail actually decoded as 1920 × 2212. Reduced proportionally with `sips -Z 2000` to enforce the requested 2000-pixel long-edge cap; no crop or retouching. The retained JPEG is therefore a resized derivative of the bytes at the source URL.
- **Verification:** `file` identified real JPEG image data, baseline, 1736 × 2000, three components; `sips -g pixelWidth -g pixelHeight` independently reported 1736 and 2000.
- **SHA-256 of retained file:** `14518f765ab9dc07b5e9437a8799d2442e486732edec37883c4eff6417797e20`.

### Commons API evidence

The original imageinfo response and file-page wikitext are retained in [commons-marryat-dixon-metadata.json](commons-marryat-dixon-metadata.json). Retrieved with `curl`, using User-Agent `FamilyHistoryPortraitFetch/1.0 (personal research)`.

Endpoint: `https://commons.wikimedia.org/w/api.php`; parameters: `action=query`, `titles=File:Captain Frederick Marryat, 1792-1848 RMG BHC2851.tiff`, `prop=imageinfo|revisions`, `iiprop=url|extmetadata|size`, `iiurlwidth=2000`, `iiurlheight=2000`, `rvprop=content`, `rvslots=main`, `format=json`.

Requested licence metadata, transcribed from the raw API response:

| Field | Value |
| --- | --- |
| LicenseShortName | Public domain |
| UsageTerms | Public domain |
| Artist | E. Dixon |
| Credit | http://collections.rmg.co.uk/collections/objects/14324 |
| DateTimeOriginal | circa 1834–1839 |

## Frederick Marryat: additional portrait excluded

**John Simpson, National Portrait Gallery, NPG 1239:** [Commons file page](https://commons.wikimedia.org/wiki/File:Frederick_Marryat_by_John_Simpson.jpg); [NPG catalogue](https://www.npg.org.uk/collections/search/portrait/mw04224/Frederick-Marryat). The source explicitly identifies Marryat; oil on canvas by John Simpson (1782–1847). NPG dates it “engraved 1826”, while Commons `DateTimeOriginal` says 1835, so the painting date is inconsistent across records.

**Not retained because of conflicting rights statements:** Commons labels this reproduction public domain with **`{{PD-Art|PD-old-auto-expired|deathyear=1847}}`**, but the same page records a third-party copyright claim and links the NPG dispute; the NPG catalogue displays its own copyright notice. Under the task's instruction to exclude unclear/restricted images, this is a lead only. A temporary image download was removed; no Simpson image remains in this directory.

The API response is retained as [commons-marryat-simpson-metadata.json](commons-marryat-simpson-metadata.json), including `LicenseShortName=Public domain`, `UsageTerms=Public domain`, `Artist=John Simpson (1782-1847)`, `DateTimeOriginal=1835`, and the `Credit` field describing the competing copyright claim. No publication credit or reuse permission is asserted for this lead.

## Targets with no image saved

### Simms Reeve (requested dates 1826–1919)

**Nothing saved.** Searched the public web, Commons, NPG and Art UK using `"Simms Reeve" portrait`, `"Simms Reeve" barrister photograph`, `"Simms Reeve" "Recorder" portrait`, `"Simms Reeve" "photograph" "Recorder"`, plus site-restricted Commons/NPG/Art UK searches and exclusions for Anne, Sandys, Lady, Borrow and the singer. No source identifying a portrait of the requested barrister was found. Singer John Sims Reeves and his family were excluded. The [NPG R sitters index](https://www.npg.org.uk/collections/search/sita-z/?index=r) lists the singer's family, not this barrister. A recurring [Sandys painting at UMMA](https://umma.umich.edu/objects/portrait-of-a-lady-probably-anne-simms-reeve-nee-browne-of-brancaster-hall-norfolk-1987-1-158/) identifies a woman, probably Anne Simms Reeve; it is not the requested sitter. The [Norwich Heritage Henry Pulley page](https://www.norwich-heritage.co.uk/norfolkphotographs/Photographers/Henry%20Pulley/Henry_Pulley_photographer.html) discusses a portrait owned by Mr and Mrs Simms Reeve, but explicitly identifies its sitter as George Borrow. These are excluded identity matches, not substitute portraits. The requested death year was not independently established; results also contain a conflicting 1905 date.

### Herbert Reeve (1868–1956)

**Update, 15 December 2026: found.** Jethro located a photograph in the *Supplement to the Auckland Weekly News*, 3 March 1904, p. 12 (Auckland Libraries Heritage Collections AWNS-19040303-12-01; no known copyright restrictions), captioned "Rev. H. Reeve, M.A.", fourth from left standing. See [herbert-reeve-1904-source.md](herbert-reeve-1904-source.md). Cyclopedia vol. 6 p. 149 was then read: it has his biography, but its photograph is of H. W. Cottier, not Herbert. The note below records the earlier, unsuccessful search.

**Nothing saved; Cyclopedia page remains unverified.** Searched NZETC, National Library of New Zealand, Papers Past, DigitalNZ, Commons, Auckland Libraries Kura and the public web using `"Herbert Reeve" "Cyclopedia"`, `"Reeve" "Inglewood"`, `"Herbert Reeve" portrait`, `"Herbert Reeve" photograph Wanganui`, and `"Reeve" "Archdeacon" photograph`, with site restrictions for the named collections. [His biographical article](https://en.wikipedia.org/wiki/Herbert_Reeve) cites *Cyclopedia of New Zealand*, vol. 6 (1908), p.149, but does not establish a portrait on that page. The [NZETC volume](https://nzetc.victoria.ac.nz/tm/scholarly/tei-Cyc06Cycl.html) returned an access-block page to curl; the HTTP and www variants, TEI XML endpoint and a National Library archived copy also failed to provide the volume. Page 149 could not be inspected, so no claim of portrait absence is made. The [National Library catalogue](https://natlib.govt.nz/records/32990857) records a six-volume electronic facsimile, including volume 6, but this is a CD-ROM catalogue record rather than an openly downloadable portrait. Papers Past results include his [1915 appointment notice](https://paperspast.natlib.govt.nz/newspapers/WC19150409.2.38) and [1910 wedding report](https://paperspast.natlib.govt.nz/periodicals/NZGRAP19101005.2.91); their indexed text did not establish an identified portrait. DigitalNZ yielded no matching portrait in the searches. Direct National Library and DigitalNZ search pages were inaccessible, so those checks were limited to indexed public search results. A photograph-of-missioners reference in the Blain clergy directory belongs to the preceding Thomas Rees entry and was not accepted as evidence for Herbert. Next useful source check: inspect vol.6 p.149 from a library facsimile and establish the portrait caption and rights, if an image is present.

### Edmund Reeve (1758–1834), Norwich grocer and sheriff

**Nothing saved.** Searched the public web, Art UK and Norfolk Museums domains, including `museums.norfolk.gov.uk` and `norfolkmuseumscollections.org`, using `"Edmund Reeve" portrait Norwich`, `"Edmund Reeve" "portrait" sheriff`, `"Edmund Reeve" Norwich painting` and `"Edmund Reeve" "grocer" "portrait"`. No identified civic portrait or exact matching museum object page was found. Results for Sir Edmund Reeve, the seventeenth-century judge, were excluded; he is a different person. No Art UK image was downloaded. The [family site's sheriff page](https://reevehunt.com/people/edmund-reeve-sheriff) is biographical context, not an independently identified portrait source.

### Henry Adolphus Focking (c.1815–1883)

**Nothing saved.** Searched the public web, Commons and NPG using `"Henry Adolphus Focking" portrait`, `"Henry Adolphus Focking" photograph`, `"Henry Adolphus Focking" image` and `"Focking" portrait banker`, including Commons/NPG site restrictions. No source identifying a likeness of the Bayswater banker was found. A [Richmond cemetery index, p.7](https://www.richmondhistory.org.uk/wordpress/wp-content/uploads/2015/02/EARLY-AREA2.pdf#page=7) records Henry Adolphus Focking, died 4 November 1883 aged 68, and Ann Focking, died 1907; this is a textual record lead, not a portrait. The South African result dated 1887 was not assumed to identify the same person. Portrait results for other Fockings were excluded.

## Scope

All filesystem writes and temporary downloads for this task were confined to `reference/portraits/`. Failed search responses and access-block HTML were removed. No Git staging, commit or push was performed.
