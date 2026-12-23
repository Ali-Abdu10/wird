# Quran Assets

This directory contains the offline Quran dataset used by the reader.

- `quran-uthmani.xml` — original Tanzil Uthmani v1.1 source; keep it unchanged.
- `quran.json` — generated application data, preserving each source ayah's exact text.
- `LICENSE.md` and `SOURCE.md` — attribution and source details.

Run `pnpm validate:quran` to verify the source checksum and compare every bundled ayah against the original XML. Do not apply NFC/NFD normalization or otherwise alter Quran text.

The XML is the canonical source; regenerate the JSON only through a reviewed conversion process.
