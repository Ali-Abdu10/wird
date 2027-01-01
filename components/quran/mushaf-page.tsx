import { memo, useMemo } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import quranData from "../../assets/quran/quran.json";
import {
  getMushafFontFamily,
  getMushafFontMetrics,
  getMushafPage,
} from "../../lib/quran/mushaf-assets";
import {
  layoutMushafPage,
  type MushafFontMetrics,
  type MushafLine,
} from "../../lib/quran/mushaf-layout";
import { useMushafPageFont } from "./mushaf-fonts";
import { MushafPageLines } from "./mushaf-page-lines";
import { SurahHeader } from "./surah-header";

/** KFGQPC V1 Madani Mushaf: every page is a grid of 15 lines. */
const GRID_ROWS = 15;
/** Small margins so glyphs at the screen edge are never clipped. */
const PAD_X = 6;
const PAD_Y = 6;

const INK = "#1F1F1F";
const ACCENT = "#263B31";

const surahNames = quranData.surahs as { number: number; name: string }[];

/** Each header line names its own surah; a page can hold several. */
function surahTitle(pageNumber: number, line: MushafLine) {
  if (pageNumber === 1) return "سُورَةُ الْفَاتِحَةِ";
  if (pageNumber === 2) return "سُورَةُ الْبَقَرَةِ";
  const { surahNumber } = line as MushafLine & { surahNumber?: number };
  return surahNames.find((surah) => surah.number === surahNumber)?.name ?? null;
}

/**
 * Narrows the text width until one line fits one grid row. The font size is
 * derived from the width by layoutMushafPage, so the same rule applies to
 * every page: a line is never taller than its row, and 15 rows fill the height.
 */
function fitTextWidth(
  lines: MushafLine[],
  metrics: MushafFontMetrics,
  maxWidth: number,
  rowHeight: number,
): number {
  const fits = (width: number) =>
    layoutMushafPage(lines, metrics, width).lineHeight <= rowHeight;
  if (fits(maxWidth)) return maxWidth;
  // The font size is capped, so the line height is not always proportional to
  // the width. Bisection finds the widest width whose line fits its row.
  let low = 0;
  let high = maxWidth;
  for (let step = 0; step < 40; step++) {
    const middle = (low + high) / 2;
    if (fits(middle)) low = middle;
    else high = middle;
  }
  return low;
}

type Props = {
  pageNumber: number;
  width: number;
  height: number;
  isAr: boolean;
  /** "surah:ayah" to shade on the page. */
  highlightAyah?: string;
};

/** The page text. Only rendered once the page's own font is ready. */
function MushafPageText({ pageNumber, width, height, highlightAyah }: Omit<Props, "isAr">) {
  const { item, metrics, textWidth, rowHeight, lineHeight } = useMemo(() => {
    const item = getMushafPage(pageNumber);
    const metrics = getMushafFontMetrics(pageNumber);
    const rowHeight = (height - PAD_Y * 2) / GRID_ROWS;
    const textWidth = fitTextWidth(item.lines, metrics, width - PAD_X * 2, rowHeight);
    const { lineHeight } = layoutMushafPage(item.lines, metrics, textWidth);
    return { item, metrics, textWidth, rowHeight, lineHeight };
  }, [pageNumber, width, height]);

  // The page frame is centered on screen. Pages with fewer than 15 lines
  // (the opening pages) sit in the middle of the grid.
  return (
    <View
      style={{
        width,
        height,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        testID={`mushaf-page-${pageNumber}`}
        style={{
          width: textWidth,
          height: rowHeight * GRID_ROWS,
          justifyContent: item.lines.length >= GRID_ROWS ? "space-evenly" : "center",
        }}
      >
        <MushafPageLines
          lines={item.lines}
          metrics={metrics}
          width={textWidth}
          fontFamily={getMushafFontFamily(pageNumber)}
          color={INK}
          highlightAyah={highlightAyah}
          renderSurahName={(line) => {
            const title = surahTitle(pageNumber, line);
            // The Mushaf page is Arabic in every interface language.
            return title ? <SurahHeader title={title} width={textWidth} height={lineHeight} /> : null;
          }}
          renderBasmallah={() => (
            <Text
              style={{
                color: ACCENT,
                fontSize: Math.min(19, textWidth * 0.043),
                fontWeight: "600",
                textAlign: "center",
                writingDirection: "rtl",
              }}
            >
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </Text>
          )}
        />
      </View>
    </View>
  );
}

/**
 * One page of the pager: its text, or a spinner or error while its font is not
 * usable. Memoized, so turning pages does not lay out or redraw it again.
 */
export const MushafPage = memo(function MushafPage({
  pageNumber,
  width,
  height,
  isAr,
  highlightAyah,
}: Props) {
  const { status, retry } = useMushafPageFont(pageNumber);

  if (status === "ready") {
    return (
      <MushafPageText
        pageNumber={pageNumber}
        width={width}
        height={height}
        highlightAyah={highlightAyah}
      />
    );
  }

  return (
    <View
      testID={`mushaf-page-${status}-${pageNumber}`}
      style={{ width, height, alignItems: "center", justifyContent: "center", padding: 24 }}
    >
      {status === "loading" ? (
        <>
          <ActivityIndicator color={ACCENT} />
          <Text style={{ color: ACCENT, marginTop: 12 }}>
            {isAr ? `جارٍ تحميل الصفحة ${pageNumber}…` : `Loading page ${pageNumber}…`}
          </Text>
        </>
      ) : (
        <>
          <Text style={{ color: INK, textAlign: "center" }}>
            {isAr
              ? `تعذّر تحميل خط الصفحة ${pageNumber}. تأكد من الاتصال ثم أعد المحاولة.`
              : `The font for page ${pageNumber} could not load. Check your connection and try again.`}
          </Text>
          <Pressable
            testID={`mushaf-retry-${pageNumber}`}
            accessibilityRole="button"
            onPress={retry}
            style={{
              marginTop: 16,
              paddingHorizontal: 24,
              paddingVertical: 10,
              borderRadius: 20,
              backgroundColor: ACCENT,
            }}
          >
            <Text style={{ color: "#FBFAF5", fontWeight: "600" }}>
              {isAr ? "إعادة المحاولة" : "Try again"}
            </Text>
          </Pressable>
        </>
      )}
    </View>
  );
});
