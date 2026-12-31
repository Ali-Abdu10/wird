# Mushaf page-rendering PoC

This directory contains the first-page assets for the QPC V1 / KFGQPC V1 (1405H)
15-line Madani Mushaf proof of concept.

## Extract page 1 data

From the repository root, run:

```bash
python scripts/extract-mushaf-page.py
```

The script uses Python's standard library only. It reads the SQLite layout database
and word-by-word glyph JSON, validates their word-ID ranges, and writes
`assets/quran/mushaf-poc/page-1.json`, plus `font-metrics-p1.json` (the glyph
advance widths read from `p1.ttf`).

The glyph JSON's `id` values are matched to the layout database's
`first_word_id` / `last_word_id` ranges. The resulting glyph strings must be
rendered with the matching `p1.ttf` font; do not substitute the existing Tanzil
Unicode text for the glyph strings.

## Rendering rule

Draw every glyph as its own `Text`, positioned by `lib/quran/mushaf-layout.ts`.
Never join glyphs into a line string, and never use `numberOfLines` or ellipsis
with this font. `p1.ttf` maps ASCII characters to Quran words too: `.` draws the
same glyph as مَلِكِ, so a truncated line ending in `...` showed that word three
times. `tests/mushaf-rendering.test.ts` covers this.

## Current scope

- Page 1 only.
- The existing Quran reader remains unchanged.
- No full 604-font bundle is added to the application.
- Android font rendering and page geometry still require a device test.


## Structural integrity audit

Run this after extracting page 1:

```bash
python scripts/validate-mushaf-poc.py
```

The audit verifies that:

- Every source glyph has a valid, unique word ID and a matching location key.
- The saved page exactly matches the SQLite layout ranges and source glyph JSON.
- Page 1 contains no repeated word IDs or locations.
- Every Unicode codepoint used by page 1 exists in the `p1.ttf` cmap and maps to a nonzero, distinct glyph ID.

This is not a visual proof that a glyph depicts the intended Quranic word. Before using this renderer in the production Quran reader, compare the rendered page against an approved Madani Mushaf reference and verify the word-to-glyph mapping visually. Do not infer semantic correctness from cmap coverage alone.
