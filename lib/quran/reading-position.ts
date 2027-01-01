import { getAyahPage } from "./mushaf-index";

export const LAST_POSITION_KEY = "wird:quran:last-position";
export const BOOKMARK_KEY = "wird:quran:bookmark";

const LAST_PAGE = 604;

/**
 * Returns the Mushaf page of a stored position. Positions saved by the earlier
 * ayah-by-ayah reader hold a surah and an ayah, and map to that ayah's page.
 */
export function parseStoredPage(raw: string | null): number | null {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as {
      page?: unknown;
      surahNumber?: unknown;
      ayahNumber?: unknown;
    } | null;
    const page = saved?.page;
    if (typeof page === "number") {
      return Number.isInteger(page) && page >= 1 && page <= LAST_PAGE ? page : null;
    }
    if (typeof saved?.surahNumber !== "number") return null;
    const ayah = typeof saved.ayahNumber === "number" ? saved.ayahNumber : 1;
    return getAyahPage(saved.surahNumber, ayah) ?? getAyahPage(saved.surahNumber, 1);
  } catch {
    return null;
  }
}

export function serializePage(page: number): string {
  return JSON.stringify({ page });
}
