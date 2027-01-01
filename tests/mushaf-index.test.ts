import { describe, expect, it } from "vitest";

import quran from "../assets/quran/quran.json";
import { getMushafPage } from "../lib/quran/mushaf-assets";
import {
  getAyahPage,
  getPageSurahs,
  getSurahStartPage,
  normalizeIndexQuery,
  parseAyahReference,
} from "../lib/quran/mushaf-index";
import { parseStoredPage, serializePage } from "../lib/quran/reading-position";

describe("Mushaf index", () => {
  it("matches the words on all 604 pages", () => {
    const seen = new Set<string>();
    for (let page = 1; page <= 604; page++) {
      const onPage = new Set<string>();
      for (const line of getMushafPage(page).lines) {
        for (const glyph of line.glyphs) {
          onPage.add(glyph.location.split(":").slice(0, 2).join(":"));
        }
      }
      const indexed = getPageSurahs(page).flatMap((part) =>
        Array.from(
          { length: part.lastAyah - part.firstAyah + 1 },
          (_, i) => `${part.surahNumber}:${part.firstAyah + i}`,
        ),
      );
      expect([...onPage]).toEqual(indexed);
      indexed.forEach((key) => seen.add(key));
    }
    expect(seen.size).toBe(quran.surahs.reduce((sum, s) => sum + s.ayahs.length, 0));
  });

  it("gives the Madani Mushaf pages", () => {
    expect([1, 2, 3, 4, 18, 36, 114].map(getSurahStartPage)).toEqual([1, 2, 50, 77, 293, 440, 604]);
    expect(getAyahPage(2, 255)).toBe(42);
    expect(getAyahPage(2, 287)).toBeNull();
    expect(getPageSurahs(604).map((part) => part.surahNumber)).toEqual([112, 113, 114]);
  });

  it("reads typed references and names", () => {
    expect(parseAyahReference("٢:٢٥٥")).toEqual({ surahNumber: 2, ayahNumber: 255, page: 42 });
    expect(parseAyahReference("115:1")).toBeNull();
    expect(normalizeIndexQuery("سورة الإخلاص")).toBe(normalizeIndexQuery("الاخلاص"));
  });
});

describe("stored reading position", () => {
  it("round-trips a page", () => {
    expect(parseStoredPage(serializePage(300))).toBe(300);
  });

  it("moves a position saved by the ayah reader to its page", () => {
    expect(parseStoredPage('{"surahNumber":2,"ayahNumber":255}')).toBe(42);
    expect(parseStoredPage('{"surahNumber":18}')).toBe(293);
  });

  it("ignores missing or damaged values", () => {
    for (const raw of [null, "", "x", "null", '{"page":605}', '{"surahNumber":200}']) {
      expect(parseStoredPage(raw)).toBeNull();
    }
  });
});
