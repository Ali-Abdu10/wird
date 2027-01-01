# Mushaf page-rendering PoC

This directory contains a multi-page proof of concept for the QPC V1 / KFGQPC V1
(1405H print) 15-line Madani Mushaf.

## Extract selected page data

Run from the repository root. With no arguments, the extractor remains backwards
compatible and extracts page 1:

```bash
python scripts/extract-mushaf-page.py
```

Extract pages 2 and 3:

```bash
python scripts/extract-mushaf-page.py 2 3
```

Or extract all three current test pages:

```bash
python scripts/extract-mushaf-page.py 1 2 3
```

For each requested page N, the script reads that page's row ranges from the
SQLite layout, resolves the matching word glyphs from the WBW JSON, and writes:

- `page-N.json`
- `font-metrics-pN.json`

It requires the matching `fonts/pN.ttf`. Metrics are read from that exact font;
page N must not be rendered with another page's font. Source layout and glyph
assets are never modified.

## Structural and font audit

After extraction, validate the same pages:

```bash
python scripts/validate-mushaf-poc.py 2 3
```

Or validate pages 1–3 together:

```bash
python scripts/validate-mushaf-poc.py 1 2 3
```

The audit checks the exact SQLite line metadata and word-ID ranges, source glyph
identity/order, unique word IDs and locations, page-specific font cmap coverage,
distinct glyph IDs for used codepoints, and exact advance-width metrics read from
the matching TTF. `spaceAdvance` uses the TTF's U+0020 advance when it is mapped;
when a page font omits U+0020, extraction and validation use the shared fallback
`floor(unitsPerEm / 25)` (about 4% em) for the layout-only gap between whole-word
glyphs. This does not add U+0020 to the used-codepoint set or weaken cmap checks
for any glyph text.

Run the regression test for extraction and validation with a font that omits
U+0020:

```bash
python tests/test_mushaf_poc.py
```

## Rendering rule

Draw every glyph as its own `Text`, positioned by
`lib/quran/mushaf-layout.ts`. Never join glyphs into a line string, and never
use `numberOfLines` or ellipsis with these fonts. Page 1's `p1.ttf` maps ASCII
`.` to the same glyph as مَلِكِ, so a truncated line ending in `...` showed
that word three times. The isolated-glyph renderer avoids platform text
truncation and positions words using the font's own advance widths.

The renderer component and layout engine are page-data/font agnostic, but every
page must receive its own matching data and metrics. Do not assume that all 604
pages share one font or one metric table.

## Current scope and limitations

- The preview reader supports pages 1–604. The UI loads the selected page, its
  metrics, and only the selected page plus adjacent page fonts by page number.
  The Metro asset registry keeps every font and JSON path explicit.
- The existing production Quran reader remains unchanged.
- No 604-font bundle is added to the application.
- Structural and cmap/advance checks do not prove that each glyph's visual shape
  is the intended Quranic word.
- Compare rendered pages against an approved Madani Mushaf reference. Android
  and web rendering still require actual device/browser visual tests before
  production integration.
