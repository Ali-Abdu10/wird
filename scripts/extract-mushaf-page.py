#!/usr/bin/env python3
"""Extract one or more QPC V1 Mushaf pages and their matching font metrics.

Usage:
  python scripts/extract-mushaf-page.py          # page 1 (backwards compatible)
  python scripts/extract-mushaf-page.py 2 3      # pages 2 and 3
  python scripts/extract-mushaf-page.py 1 2 3    # pages 1 through 3

Uses only the Python standard library and does not modify source assets.
"""
from __future__ import annotations

import argparse
import json
import sqlite3
import struct
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "assets/quran/mushaf-poc"
DB_PATH = BASE / "layout/qpc-v1-15-lines.db"
GLYPH_PATH = BASE / "script/qpc-v1-glyph-codes-wbw.json"


def font_metrics(font_path: Path, codepoints: list[int]) -> dict:
    """Read exact advance widths for used codepoints from the page's TTF."""
    spec = spec_from_file_location(
        "mushaf_validate", ROOT / "scripts/validate-mushaf-poc.py"
    )
    validator = module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(validator)
    cmap, _ = validator.font_character_map(font_path)

    data = font_path.read_bytes()
    tables = {}
    for index in range(struct.unpack_from(">H", data, 4)[0]):
        offset = 12 + index * 16
        tables[data[offset:offset + 4].decode("ascii")] = struct.unpack_from(
            ">I", data, offset + 8
        )[0]
    metric_count = struct.unpack_from(">H", data, tables["hhea"] + 34)[0]

    def advance(codepoint: int) -> int:
        if codepoint not in cmap:
            raise SystemExit(
                f"{font_path.name} has no cmap entry for U+{codepoint:04X}"
            )
        glyph_id = min(cmap[codepoint], metric_count - 1)
        return struct.unpack_from(">H", data, tables["hmtx"] + glyph_id * 4)[0]

    return {
        "unitsPerEm": struct.unpack_from(">H", data, tables["head"] + 18)[0],
        "spaceAdvance": advance(0x20),
        "advances": {f"{cp:04X}": advance(cp) for cp in codepoints},
    }


def read_source_glyphs() -> dict[int, dict[str, str]]:
    with GLYPH_PATH.open("r", encoding="utf-8") as handle:
        glyph_map = json.load(handle)
    if not isinstance(glyph_map, dict):
        raise SystemExit("Glyph JSON root must be an object.")

    glyphs_by_id: dict[int, dict[str, str]] = {}
    locations_by_id: dict[int, str] = {}
    for location, item in glyph_map.items():
        if not isinstance(item, dict):
            raise SystemExit(f"Invalid glyph entry at {location}")
        word_id = item.get("id")
        glyph_text = item.get("text")
        if not isinstance(word_id, int) or isinstance(word_id, bool):
            raise SystemExit(f"Invalid word ID for glyph location {location}")
        if not isinstance(item.get("location"), str) or item["location"] != location:
            raise SystemExit(f"Glyph key/location mismatch at {location}")
        if not isinstance(glyph_text, str) or not glyph_text:
            raise SystemExit(f"Empty or invalid glyph text at {location}")
        if word_id in glyphs_by_id:
            raise SystemExit(
                f"Duplicate word ID {word_id}: "
                f"{locations_by_id[word_id]} and {location}"
            )
        glyphs_by_id[word_id] = {"location": location, "text": glyph_text}
        locations_by_id[word_id] = location
    return glyphs_by_id


def extract_page(page_number: int, glyphs_by_id: dict[int, dict[str, str]]) -> None:
    font_path = BASE / "fonts" / f"p{page_number}.ttf"
    if not font_path.is_file():
        raise SystemExit(f"Missing required page font: {font_path.relative_to(ROOT)}")

    with sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True) as db:
        db.row_factory = sqlite3.Row
        tables = {
            row["name"] for row in db.execute(
                "SELECT name FROM sqlite_master WHERE type='table'"
            )
        }
        if "pages" not in tables:
            raise SystemExit(f"Unexpected layout DB; tables found: {sorted(tables)}")
        columns = {
            row["name"] for row in db.execute("PRAGMA table_info(pages)")
        }
        required = {
            "page_number", "line_number", "line_type", "is_centered",
            "first_word_id", "last_word_id", "surah_number",
        }
        if not required.issubset(columns):
            raise SystemExit(
                "Unexpected pages schema. Missing: "
                + ", ".join(sorted(required - columns))
            )
        rows = db.execute(
            """SELECT page_number, line_number, line_type, is_centered,
                      first_word_id, last_word_id, surah_number
               FROM pages WHERE page_number = ? ORDER BY line_number""",
            (page_number,),
        ).fetchall()

    if not rows:
        raise SystemExit(f"No layout rows found for page {page_number}.")

    output_lines = []
    missing_ids = []
    page_word_ids = []
    for row in rows:
        line = {
            "lineNumber": row["line_number"],
            "type": row["line_type"],
            "centered": bool(row["is_centered"]),
            "surahNumber": row["surah_number"],
            "firstWordId": row["first_word_id"],
            "lastWordId": row["last_word_id"],
            "glyphs": [],
        }
        if row["line_type"] == "ayah":
            first_id, last_id = row["first_word_id"], row["last_word_id"]
            if first_id is None or last_id is None or first_id > last_id:
                raise SystemExit(
                    f"Invalid word range on page {page_number}, line {row['line_number']}"
                )
            for word_id in range(first_id, last_id + 1):
                glyph = glyphs_by_id.get(word_id)
                if glyph is None:
                    missing_ids.append(word_id)
                else:
                    line["glyphs"].append(glyph)
                    page_word_ids.append(word_id)
        output_lines.append(line)

    if missing_ids:
        raise SystemExit(
            f"Page {page_number} is missing glyph IDs: "
            + ", ".join(map(str, missing_ids[:30]))
        )
    if len(page_word_ids) != len(set(page_word_ids)):
        raise SystemExit(f"Page {page_number} repeats word IDs across layout lines.")

    result = {
        "source": "QUL KFGQPC V1 layout (1405H print) + QPC V1 Glyphs WBW",
        "page": page_number,
        "linesPerPage": 15,
        "fontAsset": f"./fonts/p{page_number}.ttf",
        "lineCount": len(output_lines),
        "lines": output_lines,
    }
    output_path = BASE / f"page-{page_number}.json"
    metrics_path = BASE / f"font-metrics-p{page_number}.json"
    output_path.write_text(
        json.dumps(result, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    codepoints = sorted({
        ord(char)
        for line in output_lines
        for glyph in line["glyphs"]
        for char in glyph["text"]
    })
    metrics_path.write_text(
        json.dumps(font_metrics(font_path, codepoints), indent=2) + "\n",
        encoding="utf-8",
    )
    print(
        f"Extracted page {page_number}: {len(output_lines)} layout lines, "
        f"{len(page_word_ids)} glyph words"
    )
    print(f"  Data: {output_path.relative_to(ROOT)}")
    print(f"  Metrics: {metrics_path.relative_to(ROOT)}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "pages", nargs="*", type=int, default=[1],
        help="page numbers to extract (default: 1)",
    )
    args = parser.parse_args()
    if not args.pages or any(page < 1 or page > 604 for page in args.pages):
        parser.error("provide page numbers between 1 and 604")
    if len(args.pages) != len(set(args.pages)):
        parser.error("page numbers must not be repeated")
    for path in (DB_PATH, GLYPH_PATH):
        if not path.is_file():
            raise SystemExit(f"Missing required PoC asset: {path.relative_to(ROOT)}")
    glyphs_by_id = read_source_glyphs()
    for page_number in args.pages:
        extract_page(page_number, glyphs_by_id)
    print("Extraction complete. Structural and visual validation are separate steps.")


if __name__ == "__main__":
    main()
