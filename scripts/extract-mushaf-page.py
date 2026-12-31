#!/usr/bin/env python3
"""Extract and validate page 1 of the QPC V1 Mushaf PoC.

Uses only Python's standard library. Run from the repository root:
  python scripts/extract-mushaf-page.py

The script does not modify source assets. It writes a compact, reviewable
page-1.json next to the PoC assets.
"""
from __future__ import annotations

import json
import sqlite3
import struct
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "assets/quran/mushaf-poc"
DB_PATH = BASE / "layout/qpc-v1-15-lines.db"
GLYPH_PATH = BASE / "script/qpc-v1-glyph-codes-wbw.json"
OUTPUT_PATH = BASE / "page-1.json"
METRICS_PATH = BASE / "font-metrics-p1.json"
FONT_PATH = BASE / "fonts/p1.ttf"


def font_metrics(codepoints: list[int]) -> dict:
    """Advance widths (font units) the renderer uses to place each glyph."""
    spec = spec_from_file_location(
        "mushaf_validate", ROOT / "scripts/validate-mushaf-poc.py"
    )
    validator = module_from_spec(spec)
    spec.loader.exec_module(validator)
    cmap, _ = validator.font_character_map(FONT_PATH)

    data = FONT_PATH.read_bytes()
    tables = {}
    for index in range(struct.unpack_from(">H", data, 4)[0]):
        offset = 12 + index * 16
        tables[data[offset:offset + 4].decode("ascii")] = struct.unpack_from(
            ">I", data, offset + 8
        )[0]
    metric_count = struct.unpack_from(">H", data, tables["hhea"] + 34)[0]

    def advance(codepoint: int) -> int:
        glyph_id = min(cmap[codepoint], metric_count - 1)
        return struct.unpack_from(">H", data, tables["hmtx"] + glyph_id * 4)[0]

    return {
        "unitsPerEm": struct.unpack_from(">H", data, tables["head"] + 18)[0],
        "spaceAdvance": advance(0x20),
        "advances": {f"{cp:04X}": advance(cp) for cp in codepoints},
    }


def main() -> None:
    for path in (DB_PATH, GLYPH_PATH, BASE / "fonts/p1.ttf"):
        if not path.is_file():
            raise SystemExit(f"Missing required PoC asset: {path.relative_to(ROOT)}")

    with sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True) as db:
        db.row_factory = sqlite3.Row
        tables = {
            row["name"]
            for row in db.execute(
                "SELECT name FROM sqlite_master WHERE type='table'"
            )
        }
        if "pages" not in tables:
            raise SystemExit(f"Unexpected layout DB; tables found: {sorted(tables)}")

        columns = {
            row["name"]
            for row in db.execute("PRAGMA table_info(pages)")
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
               FROM pages WHERE page_number = 1 ORDER BY line_number"""
        ).fetchall()

    if not rows:
        raise SystemExit("No rows found for page 1 in the layout database.")

    with GLYPH_PATH.open("r", encoding="utf-8") as handle:
        glyph_map = json.load(handle)

    glyphs_by_id = {}
    locations_by_id = {}
    for location, item in glyph_map.items():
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
        glyphs_by_id[word_id] = {
            "location": location,
            "text": glyph_text,
        }
        locations_by_id[word_id] = location

    output_lines = []
    missing_ids = []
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
            first_id = row["first_word_id"]
            last_id = row["last_word_id"]
            if first_id is None or last_id is None or first_id > last_id:
                raise SystemExit(f"Invalid word range on line {row['line_number']}")
            for word_id in range(first_id, last_id + 1):
                glyph = glyphs_by_id.get(word_id)
                if glyph is None:
                    missing_ids.append(word_id)
                else:
                    line["glyphs"].append(glyph)

        output_lines.append(line)

    if missing_ids:
        raise SystemExit(
            "Glyph map is missing layout word IDs: "
            + ", ".join(map(str, missing_ids[:30]))
        )

    result = {
        "source": "QUL KFGQPC V1 layout (1405H print) + QPC V1 Glyphs WBW",
        "page": 1,
        "linesPerPage": 15,
        "fontAsset": "./fonts/p1.ttf",
        "lineCount": len(output_lines),
        "lines": output_lines,
    }
    OUTPUT_PATH.write_text(
        json.dumps(result, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    codepoints = sorted(
        ord(glyph["text"]) for line in output_lines for glyph in line["glyphs"]
    )
    METRICS_PATH.write_text(
        json.dumps(font_metrics(codepoints), indent=2) + "\n", encoding="utf-8"
    )

    print(f"Extracted page 1: {len(output_lines)} layout lines")
    print(f"Glyph words: {sum(len(line['glyphs']) for line in output_lines)}")
    print(f"Output: {OUTPUT_PATH.relative_to(ROOT)}")
    print("Review line types, word ranges, and the visual result before app integration.")


if __name__ == "__main__":
    main()
