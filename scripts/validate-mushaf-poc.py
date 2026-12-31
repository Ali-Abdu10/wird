#!/usr/bin/env python3
"""Audit the page-1 QPC Mushaf data, font cmap, and extraction integrity.

Run from the repository root:
  python scripts/validate-mushaf-poc.py

This is a structural audit. It cannot prove that a glyph's visual shape is the
correct Quranic word; that still requires comparison with an approved Mushaf
page image or a separately verified word-to-glyph reference.
"""
from __future__ import annotations

import json
import sqlite3
import struct
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "assets/quran/mushaf-poc"
DB_PATH = BASE / "layout/qpc-v1-15-lines.db"
GLYPH_PATH = BASE / "script/qpc-v1-glyph-codes-wbw.json"
FONT_PATH = BASE / "fonts/p1.ttf"
PAGE_PATH = BASE / "page-1.json"


def require(condition: bool, message: str) -> None:
    if not condition:
        raise SystemExit(f"FAIL: {message}")


def read_u16(data: bytes, offset: int) -> int:
    return struct.unpack_from(">H", data, offset)[0]


def read_i16(data: bytes, offset: int) -> int:
    return struct.unpack_from(">h", data, offset)[0]


def read_u32(data: bytes, offset: int) -> int:
    return struct.unpack_from(">I", data, offset)[0]


def font_character_map(font_path: Path) -> tuple[dict[int, int], int]:
    """Return Unicode codepoint -> glyph ID from a TrueType cmap format 4."""
    data = font_path.read_bytes()
    require(len(data) >= 12, "p1.ttf is too small to be a valid sfnt font")
    require(data[:4] in (b"\x00\x01\x00\x00", b"true"),
            "p1.ttf is not a supported TrueType sfnt font")

    table_count = read_u16(data, 4)
    tables: dict[str, tuple[int, int]] = {}
    for index in range(table_count):
        offset = 12 + index * 16
        require(offset + 16 <= len(data), "truncated sfnt table directory")
        tag = data[offset:offset + 4].decode("ascii", errors="replace")
        table_offset = read_u32(data, offset + 8)
        table_length = read_u32(data, offset + 12)
        require(table_offset + table_length <= len(data),
                f"font table {tag} points outside the file")
        tables[tag] = (table_offset, table_length)

    require("cmap" in tables and "maxp" in tables,
            "font must contain cmap and maxp tables")
    maxp_offset, _ = tables["maxp"]
    glyph_count = read_u16(data, maxp_offset + 4)
    cmap_offset, cmap_length = tables["cmap"]
    require(cmap_length >= 4, "font cmap table is truncated")
    encoding_count = read_u16(data, cmap_offset + 2)

    selected = None
    for index in range(encoding_count):
        record = cmap_offset + 4 + index * 8
        platform = read_u16(data, record)
        encoding = read_u16(data, record + 2)
        subtable = cmap_offset + read_u32(data, record + 4)
        require(subtable + 2 <= cmap_offset + cmap_length,
                "cmap subtable offset is outside cmap")
        fmt = read_u16(data, subtable)
        if fmt == 4 and (selected is None or platform == 0):
            selected = (subtable, platform, encoding)

    require(selected is not None,
            "p1.ttf has no Unicode cmap format-4 subtable")
    subtable, _, _ = selected
    length = read_u16(data, subtable + 2)
    require(length >= 16 and subtable + length <= cmap_offset + cmap_length,
            "cmap format-4 subtable is truncated")

    seg_count = read_u16(data, subtable + 6) // 2
    require(seg_count > 0, "cmap format-4 has no segments")
    end_base = subtable + 14
    start_base = end_base + seg_count * 2 + 2
    delta_base = start_base + seg_count * 2
    range_base = delta_base + seg_count * 2
    require(range_base + seg_count * 2 <= subtable + length,
            "cmap format-4 arrays exceed subtable length")

    mapping: dict[int, int] = {}
    for segment in range(seg_count):
        end_code = read_u16(data, end_base + segment * 2)
        start_code = read_u16(data, start_base + segment * 2)
        delta = read_i16(data, delta_base + segment * 2)
        range_offset_position = range_base + segment * 2
        range_offset = read_u16(data, range_offset_position)
        if start_code > end_code:
            continue
        for codepoint in range(start_code, min(end_code, 0xFFFF) + 1):
            if range_offset == 0:
                glyph_id = (codepoint + delta) & 0xFFFF
            else:
                glyph_position = (
                    range_offset_position + range_offset
                    + 2 * (codepoint - start_code)
                )
                require(glyph_position + 2 <= subtable + length,
                        "cmap glyph array points outside format-4 subtable")
                glyph_id = read_u16(data, glyph_position)
                if glyph_id:
                    glyph_id = (glyph_id + delta) & 0xFFFF
            if glyph_id:
                mapping[codepoint] = glyph_id

    require(all(0 < glyph_id < glyph_count for glyph_id in mapping.values()),
            "cmap references a glyph outside maxp.numGlyphs")
    return mapping, glyph_count


def main() -> None:
    for path in (DB_PATH, GLYPH_PATH, FONT_PATH, PAGE_PATH):
        require(path.is_file(), f"missing required asset: {path.relative_to(ROOT)}")

    with GLYPH_PATH.open("r", encoding="utf-8") as handle:
        source_glyphs = json.load(handle)
    require(isinstance(source_glyphs, dict), "glyph JSON root must be an object")

    glyphs_by_id: dict[int, dict[str, str]] = {}
    locations_by_id: dict[int, str] = {}
    for key, item in source_glyphs.items():
        require(isinstance(item, dict), f"glyph entry {key} must be an object")
        word_id = item.get("id")
        location = item.get("location")
        glyph_text = item.get("text")
        require(isinstance(word_id, int) and not isinstance(word_id, bool),
                f"glyph entry {key} has an invalid id")
        require(isinstance(location, str) and location == key,
                f"glyph key/location mismatch: {key} != {location}")
        require(isinstance(glyph_text, str) and glyph_text,
                f"glyph entry {key} has empty or invalid text")
        require(word_id not in glyphs_by_id,
                f"duplicate word id {word_id}: {locations_by_id.get(word_id)} and {location}")
        glyphs_by_id[word_id] = {"location": location, "text": glyph_text}
        locations_by_id[word_id] = location

    with sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True) as db:
        db.row_factory = sqlite3.Row
        tables = {
            row["name"] for row in db.execute(
                "SELECT name FROM sqlite_master WHERE type='table'"
            )
        }
        require("pages" in tables, "layout database has no pages table")
        columns = {
            row["name"] for row in db.execute("PRAGMA table_info(pages)")
        }
        required_columns = {
            "page_number", "line_number", "line_type", "is_centered",
            "first_word_id", "last_word_id", "surah_number",
        }
        require(required_columns.issubset(columns),
                "layout pages table is missing required columns")
        layout_rows = db.execute(
            """SELECT page_number, line_number, line_type, is_centered,
                      first_word_id, last_word_id, surah_number
               FROM pages WHERE page_number = 1 ORDER BY line_number"""
        ).fetchall()

    with PAGE_PATH.open("r", encoding="utf-8") as handle:
        page_data = json.load(handle)
    require(page_data.get("page") == 1, "page-1.json does not describe page 1")
    require(len(layout_rows) == len(page_data.get("lines", [])),
            "page-1.json line count differs from the layout database")

    page_word_ids: list[int] = []
    page_locations: list[str] = []
    for row, saved_line in zip(layout_rows, page_data["lines"], strict=True):
        expected_meta = {
            "lineNumber": row["line_number"],
            "type": row["line_type"],
            "centered": bool(row["is_centered"]),
            "surahNumber": row["surah_number"],
            "firstWordId": row["first_word_id"],
            "lastWordId": row["last_word_id"],
        }
        for field, expected in expected_meta.items():
            require(saved_line.get(field) == expected,
                    f"line {row['line_number']} metadata mismatch for {field}")

        expected_glyphs = []
        if row["line_type"] == "ayah":
            first_id, last_id = row["first_word_id"], row["last_word_id"]
            require(first_id is not None and last_id is not None and first_id <= last_id,
                    f"invalid layout word range on line {row['line_number']}")
            for word_id in range(first_id, last_id + 1):
                require(word_id in glyphs_by_id,
                        f"layout references missing word id {word_id}")
                glyph = glyphs_by_id[word_id]
                expected_glyphs.append(glyph)
                page_word_ids.append(word_id)
                page_locations.append(glyph["location"])

        require(saved_line.get("glyphs") == expected_glyphs,
                f"line {row['line_number']} glyph sequence differs from source data")

    require(len(page_word_ids) == len(set(page_word_ids)),
            "a word id is repeated across page-1 layout lines")
    require(len(page_locations) == len(set(page_locations)),
            "a word location is repeated across page-1 layout lines")
    require(len(page_word_ids) == 36,
            f"expected 36 word glyphs on page 1, found {len(page_word_ids)}")

    cmap, glyph_count = font_character_map(FONT_PATH)
    used_codepoints: dict[int, list[str]] = defaultdict(list)
    for line in page_data["lines"]:
        for glyph in line["glyphs"]:
            for char in glyph["text"]:
                codepoint = ord(char)
                require(codepoint in cmap,
                        f"font has no cmap entry for U+{codepoint:04X} ({glyph['location']})")
                used_codepoints[codepoint].append(glyph["location"])

    glyph_owners: dict[int, list[int]] = defaultdict(list)
    for codepoint in used_codepoints:
        glyph_owners[cmap[codepoint]].append(codepoint)
    collisions = {
        glyph_id: codepoints
        for glyph_id, codepoints in glyph_owners.items()
        if len(codepoints) > 1
    }

    print("PASS: page-1.json exactly matches the SQLite layout + glyph source.")
    print(f"PASS: {len(source_glyphs):,} source entries; no duplicate word IDs.")
    print(f"PASS: {len(page_word_ids)} page words; no repeated IDs or locations.")
    print(
        f"PASS: all {len(used_codepoints)} distinct page codepoints map to "
        f"nonzero glyphs in p1.ttf ({glyph_count} total glyphs)."
    )
    if collisions:
        details = ", ".join(
            f"glyph {glyph_id}: "
            + "/".join(f"U+{cp:04X}" for cp in codepoints)
            for glyph_id, codepoints in sorted(collisions.items())
        )
        raise SystemExit("FAIL: distinct page codepoints share font glyphs: " + details)
    print("PASS: page codepoints map to distinct font glyph IDs.")
    print(
        "LIMIT: cmap checks prove character coverage and glyph-index separation, "
        "not that each glyph's visual shape is the correct Quranic word."
    )


if __name__ == "__main__":
    main()
