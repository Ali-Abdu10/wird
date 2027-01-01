#!/usr/bin/env python3
"""Validate extracted QPC V1 Mushaf pages against SQLite, glyph JSON and TTFs.

Usage:
  python scripts/validate-mushaf-poc.py          # page 1
  python scripts/validate-mushaf-poc.py 2 3      # pages 2 and 3
  python scripts/validate-mushaf-poc.py 1 2 3    # pages 1 through 3

This is a structural/font-metrics audit, not proof of visual word correctness.
"""
from __future__ import annotations

import argparse
import json
import sqlite3
import struct
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "assets/quran/mushaf-poc"
DB_PATH = BASE / "layout/qpc-v1-15-lines.db"
GLYPH_PATH = BASE / "script/qpc-v1-glyph-codes-wbw.json"
SPACE_ADVANCE_FALLBACK_DENOMINATOR = 25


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
    """Return Unicode codepoint -> glyph ID from a TrueType cmap format-4 table."""
    data = font_path.read_bytes()
    require(len(data) >= 12, f"{font_path.name} is too small to be a valid sfnt font")
    require(data[:4] in (bytes.fromhex("00010000"), b"true"),
            f"{font_path.name} is not a supported TrueType sfnt font")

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

    require({"cmap", "maxp", "head", "hhea", "hmtx"}.issubset(tables),
            f"{font_path.name} is missing required font tables")
    glyph_count = read_u16(data, tables["maxp"][0] + 4)
    cmap_offset, cmap_length = tables["cmap"]
    require(cmap_length >= 4, "font cmap table is truncated")
    encoding_count = read_u16(data, cmap_offset + 2)

    selected = None
    for index in range(encoding_count):
        record = cmap_offset + 4 + index * 8
        platform = read_u16(data, record)
        subtable = cmap_offset + read_u32(data, record + 4)
        require(subtable + 2 <= cmap_offset + cmap_length,
                "cmap subtable offset is outside cmap")
        if read_u16(data, subtable) == 4 and (selected is None or platform == 0):
            selected = subtable
    require(selected is not None, f"{font_path.name} has no Unicode cmap format-4 subtable")

    length = read_u16(data, selected + 2)
    require(length >= 16 and selected + length <= cmap_offset + cmap_length,
            "cmap format-4 subtable is truncated")
    seg_count = read_u16(data, selected + 6) // 2
    require(seg_count > 0, "cmap format-4 has no segments")
    end_base = selected + 14
    start_base = end_base + seg_count * 2 + 2
    delta_base = start_base + seg_count * 2
    range_base = delta_base + seg_count * 2
    require(range_base + seg_count * 2 <= selected + length,
            "cmap format-4 arrays exceed subtable length")

    mapping: dict[int, int] = {}
    for segment in range(seg_count):
        end_code = read_u16(data, end_base + segment * 2)
        start_code = read_u16(data, start_base + segment * 2)
        delta = read_i16(data, delta_base + segment * 2)
        range_position = range_base + segment * 2
        range_offset = read_u16(data, range_position)
        if start_code > end_code:
            continue
        for codepoint in range(start_code, min(end_code, 0xFFFF) + 1):
            if range_offset == 0:
                glyph_id = (codepoint + delta) & 0xFFFF
            else:
                glyph_position = range_position + range_offset + 2 * (codepoint - start_code)
                require(glyph_position + 2 <= selected + length,
                        "cmap glyph array points outside format-4 subtable")
                glyph_id = read_u16(data, glyph_position)
                if glyph_id:
                    glyph_id = (glyph_id + delta) & 0xFFFF
            if glyph_id:
                mapping[codepoint] = glyph_id

    require(all(0 < glyph_id < glyph_count for glyph_id in mapping.values()),
            f"{font_path.name} cmap references a glyph outside maxp.numGlyphs")
    return mapping, glyph_count


def read_source_glyphs() -> dict[int, dict[str, str]]:
    with GLYPH_PATH.open("r", encoding="utf-8") as handle:
        source = json.load(handle)
    require(isinstance(source, dict), "glyph JSON root must be an object")
    by_id: dict[int, dict[str, str]] = {}
    for key, item in source.items():
        require(isinstance(item, dict), f"glyph entry {key} must be an object")
        word_id, location, text = item.get("id"), item.get("location"), item.get("text")
        require(isinstance(word_id, int) and not isinstance(word_id, bool),
                f"glyph entry {key} has an invalid id")
        require(location == key, f"glyph key/location mismatch: {key} != {location}")
        require(isinstance(text, str) and bool(text), f"glyph entry {key} has empty text")
        require(word_id not in by_id, f"duplicate source word ID {word_id}")
        by_id[word_id] = {"location": location, "text": text}
    return by_id


def validate_page(page_number: int, source_glyphs: dict[int, dict[str, str]]) -> None:
    page_path = BASE / f"page-{page_number}.json"
    metrics_path = BASE / f"font-metrics-p{page_number}.json"
    font_path = BASE / "fonts" / f"p{page_number}.ttf"
    for path in (page_path, metrics_path, font_path):
        require(path.is_file(), f"missing required asset: {path.relative_to(ROOT)}")

    with sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True) as db:
        db.row_factory = sqlite3.Row
        layout = db.execute(
            """SELECT page_number, line_number, line_type, is_centered,
                      first_word_id, last_word_id, surah_number
               FROM pages WHERE page_number = ? ORDER BY line_number""",
            (page_number,),
        ).fetchall()
    require(bool(layout), f"layout database has no rows for page {page_number}")

    page = json.loads(page_path.read_text(encoding="utf-8"))
    require(page.get("page") == page_number, f"page-{page_number}.json page number mismatch")
    require(page.get("fontAsset") == f"./fonts/p{page_number}.ttf",
            f"page-{page_number}.json points to the wrong font")
    require(len(layout) == len(page.get("lines", [])),
            f"page-{page_number}.json line count differs from SQLite")

    word_ids: list[int] = []
    locations: list[str] = []
    used_codepoints: dict[int, list[str]] = defaultdict(list)
    for row, saved in zip(layout, page["lines"], strict=True):
        expected = {
            "lineNumber": row["line_number"], "type": row["line_type"],
            "centered": bool(row["is_centered"]), "surahNumber": row["surah_number"],
            "firstWordId": row["first_word_id"], "lastWordId": row["last_word_id"],
        }
        for field, value in expected.items():
            require(saved.get(field) == value,
                    f"page {page_number} line {row['line_number']} metadata mismatch: {field}")
        expected_glyphs = []
        if row["line_type"] == "ayah":
            first_id, last_id = row["first_word_id"], row["last_word_id"]
            require(first_id is not None and last_id is not None and first_id <= last_id,
                    f"page {page_number} line {row['line_number']} has invalid word range")
            for word_id in range(first_id, last_id + 1):
                require(word_id in source_glyphs,
                        f"page {page_number} layout references missing word ID {word_id}")
                glyph = source_glyphs[word_id]
                expected_glyphs.append(glyph)
                word_ids.append(word_id)
                locations.append(glyph["location"])
                for char in glyph["text"]:
                    used_codepoints[ord(char)].append(glyph["location"])
        require(saved.get("glyphs") == expected_glyphs,
                f"page {page_number} line {row['line_number']} glyphs differ from source")

    require(len(word_ids) == len(set(word_ids)),
            f"page {page_number} repeats word IDs across lines")
    require(len(locations) == len(set(locations)),
            f"page {page_number} repeats glyph locations across lines")

    cmap, glyph_count = font_character_map(font_path)
    for cp, owners in used_codepoints.items():
        require(cp in cmap,
                f"{font_path.name} has no U+{cp:04X} mapping used by {owners[0]}")
    owners_by_glyph: dict[int, list[int]] = defaultdict(list)
    for cp in used_codepoints:
        owners_by_glyph[cmap[cp]].append(cp)
    collisions = {gid: cps for gid, cps in owners_by_glyph.items() if len(cps) > 1}
    require(not collisions,
            f"{font_path.name} has cmap collisions for used codepoints: {collisions}")

    metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
    require(metrics.get("unitsPerEm") == read_u16(font_path.read_bytes(),
            _font_table_offset(font_path, "head") + 18),
            f"{metrics_path.name} unitsPerEm differs from font")
    require(set(metrics.get("advances", {})) == {f"{cp:04X}" for cp in used_codepoints},
            f"{metrics_path.name} advance keys do not exactly match page codepoints")
    actual_advances, actual_space = read_advances(font_path, cmap, set(used_codepoints))
    require(metrics.get("spaceAdvance") == actual_space,
            f"{metrics_path.name} spaceAdvance differs from font")
    for cp in used_codepoints:
        require(metrics["advances"][f"{cp:04X}"] == actual_advances[cp],
                f"{metrics_path.name} has incorrect advance for U+{cp:04X}")

    print(
        f"PASS page {page_number}: {len(layout)} lines, {len(word_ids)} glyph words, "
        f"{len(used_codepoints)} codepoints; {font_path.name} has {glyph_count} glyphs."
    )
    print(f"PASS page {page_number}: exact SQLite/source match, unique IDs/locations, "
          "cmap coverage, distinct glyph IDs, and exact TTF advance metrics.")


def _font_table_offset(font_path: Path, tag_name: str) -> int:
    data = font_path.read_bytes()
    for index in range(read_u16(data, 4)):
        record = 12 + index * 16
        if data[record:record + 4].decode("ascii") == tag_name:
            return read_u32(data, record + 8)
    raise SystemExit(f"FAIL: {font_path.name} missing {tag_name} table")


def read_advances(font_path: Path, cmap: dict[int, int], codepoints: set[int]):
    data = font_path.read_bytes()
    hhea = _font_table_offset(font_path, "hhea")
    hmtx = _font_table_offset(font_path, "hmtx")
    metric_count = read_u16(data, hhea + 34)

    def advance(cp: int) -> int:
        require(cp in cmap, f"{font_path.name} has no cmap entry for U+{cp:04X}")
        glyph_id = min(cmap[cp], metric_count - 1)
        return read_u16(data, hmtx + glyph_id * 4)

    result = {cp: advance(cp) for cp in codepoints}
    if 0x20 in cmap:
        space_advance = advance(0x20)
    else:
        units_per_em = read_u16(data, _font_table_offset(font_path, "head") + 18)
        require(units_per_em > 0, f"{font_path.name} has invalid unitsPerEm")
        space_advance = max(1, units_per_em // SPACE_ADVANCE_FALLBACK_DENOMINATOR)
    return result, space_advance


def read_font_metrics(font_path: Path, codepoints: set[int]) -> dict:
    cmap, _ = font_character_map(font_path)
    advances, space_advance = read_advances(font_path, cmap, codepoints)
    data = font_path.read_bytes()
    units_per_em = read_u16(data, _font_table_offset(font_path, "head") + 18)
    return {
        "unitsPerEm": units_per_em,
        "spaceAdvance": space_advance,
        "advances": {f"{cp:04X}": advances[cp] for cp in sorted(codepoints)},
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pages", nargs="*", type=int, default=[1])
    args = parser.parse_args()
    if not args.pages or any(page < 1 or page > 604 for page in args.pages):
        parser.error("provide page numbers between 1 and 604")
    if len(args.pages) != len(set(args.pages)):
        parser.error("page numbers must not be repeated")
    require(DB_PATH.is_file(), f"missing {DB_PATH.relative_to(ROOT)}")
    require(GLYPH_PATH.is_file(), f"missing {GLYPH_PATH.relative_to(ROOT)}")
    source_glyphs = read_source_glyphs()
    print(f"PASS source: {len(source_glyphs):,} entries, no duplicate word IDs.")
    for page_number in args.pages:
        validate_page(page_number, source_glyphs)
    print("LIMIT: structural/font checks do not prove each glyph's visual shape is "
          "the correct Quranic word; visual comparison with an approved Mushaf is required.")


if __name__ == "__main__":
    main()
