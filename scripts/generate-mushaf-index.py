#!/usr/bin/env python3
"""Builds assets/quran/mushaf-index.json (ayah -> Mushaf page) from the page files.

Run from the repository root after changing any page file.
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
QURAN = ROOT / "assets/quran/quran.json"
PAGES = ROOT / "assets/quran/mushaf-poc"
OUTPUT = ROOT / "assets/quran/mushaf-index.json"


def main() -> None:
    surahs = json.loads(QURAN.read_text(encoding="utf-8"))["surahs"]
    found: dict[tuple[int, int], int] = {}
    for page in range(1, 605):
        data = json.loads((PAGES / f"page-{page}.json").read_text(encoding="utf-8"))
        for line in data["lines"]:
            for glyph in line["glyphs"]:
                surah, ayah, _ = map(int, glyph["location"].split(":"))
                found.setdefault((surah, ayah), page)

    ayah_pages = [
        [found[(surah["number"], ayah["number"])] for ayah in surah["ayahs"]]
        for surah in surahs
    ]
    OUTPUT.write_text(
        json.dumps({"ayahPages": ayah_pages}, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
