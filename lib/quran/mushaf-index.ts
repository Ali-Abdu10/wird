import indexData from "../../assets/quran/mushaf-index.json";

/** `ayahPages[surah - 1][ayah - 1]` is the Mushaf page that holds the ayah. */
const ayahPages: readonly (readonly number[])[] = indexData.ayahPages;

export type PageSurah = { surahNumber: number; firstAyah: number; lastAyah: number };

let pageContents: PageSurah[][] | null = null;

export function getAyahPage(surahNumber: number, ayahNumber: number): number | null {
  return ayahPages[surahNumber - 1]?.[ayahNumber - 1] ?? null;
}

/** The page of the surah's first ayah, as a printed Mushaf index lists it. */
export function getSurahStartPage(surahNumber: number): number | null {
  return getAyahPage(surahNumber, 1);
}

/** The surahs on a page, in reading order, with the ayahs the page holds. */
export function getPageSurahs(pageNumber: number): readonly PageSurah[] {
  if (!pageContents) {
    const contents: PageSurah[][] = [];
    ayahPages.forEach((pages, surahIndex) => {
      pages.forEach((page, ayahIndex) => {
        const surahs = (contents[page] ??= []);
        const last = surahs[surahs.length - 1];
        if (last?.surahNumber === surahIndex + 1) last.lastAyah = ayahIndex + 1;
        else {
          surahs.push({
            surahNumber: surahIndex + 1,
            firstAyah: ayahIndex + 1,
            lastAyah: ayahIndex + 1,
          });
        }
      });
    });
    pageContents = contents;
  }
  return pageContents[pageNumber] ?? [];
}

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Makes typed searches forgiving: Arabic digits, hamza forms and harakat. */
export function normalizeIndexQuery(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase()
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)))
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/^سوره\s+/, "");
}

/** Reads "2:255" (or "٢:٢٥٥"), returning null unless that ayah exists. */
export function parseAyahReference(value: string) {
  const match = /^(\d{1,3})\s*[:：]\s*(\d{1,3})$/.exec(normalizeIndexQuery(value));
  if (!match) return null;
  const surahNumber = Number(match[1]);
  const ayahNumber = Number(match[2]);
  const page = getAyahPage(surahNumber, ayahNumber);
  return page ? { surahNumber, ayahNumber, page } : null;
}
