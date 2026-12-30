import { describe, expect, it } from "vitest";

import quranJson from "../assets/quran/quran.json";
import {
  JUZ_STARTS,
  PAGE_STARTS,
  SURAH_META,
  TOTAL_AYAHS,
  TOTAL_JUZS,
  TOTAL_PAGES,
  TOTAL_SURAHS,
  clampQuranPosition,
  getJuzForPosition,
  getPageForPosition,
  getPositionForJuz,
  getPositionForPage,
  normalizeArabicForSearch,
} from "../features/quran/metadata";

describe("quran metadata", () => {
  it("matches canonical Tanzil quran.json surah and ayah counts exactly", () => {
    expect(SURAH_META).toHaveLength(TOTAL_SURAHS);
    expect(quranJson.surahs).toHaveLength(TOTAL_SURAHS);

    let total = 0;
    for (let i = 0; i < TOTAL_SURAHS; i++) {
      expect(SURAH_META[i].number).toBe(quranJson.surahs[i].number);
      expect(SURAH_META[i].ayahs).toBe(quranJson.surahs[i].ayahs.length);
      expect(SURAH_META[i].name).toBe(quranJson.surahs[i].name);
      total += SURAH_META[i].ayahs;
    }
    expect(total).toBe(TOTAL_AYAHS);
  });

  it("has strictly monotonic, in-range 30 juz and 604 page boundaries", () => {
    expect(JUZ_STARTS).toHaveLength(TOTAL_JUZS);
    expect(PAGE_STARTS).toHaveLength(TOTAL_PAGES);

    const checkMonotonic = (table: readonly (readonly [number, number])[]) => {
      for (let i = 0; i < table.length; i++) {
        const [s, a] = table[i];
        expect(s).toBeGreaterThanOrEqual(1);
        expect(s).toBeLessThanOrEqual(114);
        expect(a).toBeGreaterThanOrEqual(1);
        expect(a).toBeLessThanOrEqual(SURAH_META[s - 1].ayahs);
        if (i > 0) {
          const [ps, pa] = table[i - 1];
          expect(s > ps || (s === ps && a > pa)).toBe(true);
        }
      }
    };

    checkMonotonic(JUZ_STARTS);
    checkMonotonic(PAGE_STARTS);
  });

  it("maps known Madani Mushaf landmarks accurately", () => {
    expect(getPageForPosition(1, 1)).toBe(1);
    expect(getJuzForPosition(1, 1)).toBe(1);
    expect(getPageForPosition(2, 1)).toBe(2);
    expect(getPageForPosition(67, 1)).toBe(562);
    expect(getJuzForPosition(67, 1)).toBe(29);
    expect(getPositionForJuz(30)).toEqual({ surahNumber: 78, ayahNumber: 1 });
    expect(getPageForPosition(114, 6)).toBe(604);
    expect(getJuzForPosition(114, 6)).toBe(30);
    expect(getPositionForPage(562)).toEqual({ surahNumber: 67, ayahNumber: 1 });
  });

  it("clamps out-of-range positions and normalizes Arabic search queries only", () => {
    expect(clampQuranPosition(0, -5)).toEqual({ surahNumber: 1, ayahNumber: 1 });
    expect(clampQuranPosition(999, 999)).toEqual({ surahNumber: 114, ayahNumber: 6 });

    expect(normalizeArabicForSearch("بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ")).toBe(
      "بسم الله الرحمن الرحيم",
    );
    expect(normalizeArabicForSearch("الحَمْدُ")).toBe("الحمد");
  });
});
