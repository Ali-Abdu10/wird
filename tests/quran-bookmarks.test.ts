import { describe, expect, it } from "vitest";

import {
  buildLocalBookmark,
  describeWirdTargetHint,
  parseLocalBookmark,
  resolveBookmarkSync,
} from "../features/quran/bookmarks";
import type { ReadingBookmark } from "../types/domain";

const remoteSample: ReadingBookmark = {
  id: "bm-1",
  userId: "user-1",
  surahNumber: 67,
  ayahNumber: 1,
  surahName: "الملك",
  pageNumber: 562,
  juzNumber: 29,
  updatedAt: "2026-12-29T12:00:00.000Z",
};

describe("quran bookmark sync", () => {
  it("parses legacy { surahNumber, ayahNumber } records with computed page & juz", () => {
    const parsed = parseLocalBookmark(JSON.stringify({ surahNumber: 67, ayahNumber: 1 }));
    expect(parsed).not.toBeNull();
    expect(parsed?.pageNumber).toBe(562);
    expect(parsed?.juzNumber).toBe(29);
    expect(parsed?.surahName).toBe("الملك");
    expect(parsed?.synced).toBe(false);
  });

  it("rejects corrupt or out-of-range bookmark payloads", () => {
    expect(parseLocalBookmark(null)).toBeNull();
    expect(parseLocalBookmark("{not json")).toBeNull();
    expect(parseLocalBookmark(JSON.stringify({ surahNumber: 0 }))).toBeNull();
    expect(parseLocalBookmark(JSON.stringify({ surahNumber: 115 }))).toBeNull();
  });

  it("resolves offline/online conflicts using latest timestamp", () => {
    expect(resolveBookmarkSync(null, null)).toEqual({ action: "none" });
    expect(resolveBookmarkSync(null, remoteSample).action).toBe("use_remote");

    const olderLocal = buildLocalBookmark(2, 1, {
      updatedAt: "2026-12-29T10:00:00.000Z",
      synced: true,
    });
    expect(resolveBookmarkSync(olderLocal, remoteSample).action).toBe("use_remote");

    const newerLocal = buildLocalBookmark(18, 1, {
      updatedAt: "2026-12-29T14:00:00.000Z",
      synced: false,
    });
    expect(resolveBookmarkSync(newerLocal, remoteSample).action).toBe("push_local");

    const sameTimeUnsynced = buildLocalBookmark(67, 1, {
      updatedAt: remoteSample.updatedAt,
      synced: false,
    });
    expect(resolveBookmarkSync(sameTimeUnsynced, remoteSample).action).toBe("push_local");

    const sameTimeSynced = buildLocalBookmark(67, 1, {
      updatedAt: remoteSample.updatedAt,
      synced: true,
    });
    expect(resolveBookmarkSync(sameTimeSynced, remoteSample).action).toBe("none");
  });

  it("formats target hints across pages, juz, surah, and ayahs", () => {
    expect(
      describeWirdTargetHint({ unitType: "pages", targetAmount: 2, startReference: null }, 67, 1, false),
    ).toContain("562–563");
    expect(
      describeWirdTargetHint({ unitType: "juz", targetAmount: 1, startReference: null }, 67, 1, true),
    ).toContain("الجزء 29");
    expect(
      describeWirdTargetHint({ unitType: "ayahs", targetAmount: 5, startReference: null }, 1, 5, false),
    ).toContain("+2");
    expect(
      describeWirdTargetHint({ unitType: "surah", targetAmount: 1, startReference: null }, 1, 1, false),
    ).toContain("Al-Faatiha");
  });
});
