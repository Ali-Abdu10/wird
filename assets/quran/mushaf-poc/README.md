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
`assets/quran/mushaf-poc/page-1.json`.

The glyph JSON's `id` values are matched to the layout database's
`first_word_id` / `last_word_id` ranges. The resulting glyph strings must be
rendered with the matching `p1.ttf` font; do not substitute the existing Tanzil
Unicode text for the glyph strings.

## Current scope

- Page 1 only.
- The existing Quran reader remains unchanged.
- No full 604-font bundle is added to the application.
- Android font rendering and page geometry still require a device test.
