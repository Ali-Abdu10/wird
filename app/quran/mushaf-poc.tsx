import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import quranData from "@/assets/quran/quran.json";
import { AuthGuard } from "@/components/auth-guard";
import { MushafPageLines } from "@/components/quran/mushaf-page-lines";
import { MushafPager } from "@/components/quran/mushaf-pager";
import { SURAH_TITLE_FONT, SurahHeader } from "@/components/quran/surah-header";
import { useLocalization } from "@/lib/localization-provider";
import { layoutMushafPage, type MushafLine, type MushafFontMetrics } from "@/lib/quran/mushaf-layout";
import {
  TOTAL_MUSHAF_PAGES,
  getMushafFontAsset,
  getMushafFontFamily,
  getMushafFontMetrics,
  getMushafNeighborPageNumbers,
  getMushafPage,
} from "@/lib/quran/mushaf-assets";

/** KFGQPC V1 Madani Mushaf: every page is a grid of 15 lines. */
const GRID_ROWS = 15;
/** Small margins so glyphs at the screen edge are never clipped. */
const PAD_X = 6;
const PAD_Y = 6;
const HEADER_HEIGHT = 44;

const PAGE_BACKGROUND = "#FBFAF5";
const INK = "#1F1F1F";
const ACCENT = "#263B31";

const surahNames = quranData.surahs as Array<{ number: number; name: string }>;

function surahTitleForPage(pageNumber: number, pageLines: MushafLine[]) {
  if (pageNumber === 1) return "سُورَةُ الْفَاتِحَةِ";
  if (pageNumber === 2) return "سُورَةُ الْبَقَرَةِ";
  const surahLine = pageLines.find((line) => line.type === "surah_name") as
    | (MushafLine & { surahNumber?: number })
    | undefined;
  if (!surahLine?.surahNumber) return null;
  return surahNames.find((surah) => surah.number === surahLine.surahNumber)?.name ?? null;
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

function MushafPagePreview() {
  const { language } = useLocalization();
  const isAr = language === "ar";
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [selectedPageIndex, setSelectedPageIndex] = useState(0);
  const [jumpText, setJumpText] = useState("1");
  const [area, setArea] = useState<{ width: number; height: number } | null>(null);

  const selectedPageNumber = selectedPageIndex + 1;
  const neighborFonts = getMushafNeighborPageNumbers(selectedPageNumber).reduce<Record<string, number>>(
    (fonts, pageNumber) => {
      fonts[getMushafFontFamily(pageNumber)] = getMushafFontAsset(pageNumber);
      return fonts;
    },
    {},
  );
  const [fontsLoaded, fontError] = useFonts({
    ...neighborFonts,
    [SURAH_TITLE_FONT]: require("../../assets/fonts/Amiri_700Bold.ttf"),
  });

  const setPageNumber = useCallback((pageNumber: number) => {
    const nextPage = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, Math.trunc(pageNumber)));
    setSelectedPageIndex(nextPage - 1);
    setJumpText(String(nextPage));
  }, []);

  const handleSelectedIndexChange = useCallback(
    (index: number) => setPageNumber(index + 1),
    [setPageNumber],
  );

  const jumpToTypedPage = useCallback(() => {
    const parsed = Number.parseInt(jumpText, 10);
    if (Number.isFinite(parsed)) setPageNumber(parsed);
  }, [jumpText, setPageNumber]);

  const renderPage = useCallback(
    (index: number) => {
      if (!area) return null;
      if (Math.abs(index - selectedPageIndex) > 1) return null;
      const pageNumber = index + 1;
      const item = getMushafPage(pageNumber);
      const metrics = getMushafFontMetrics(pageNumber);
      const rowHeight = (area.height - PAD_Y * 2) / GRID_ROWS;
      const textWidth = fitTextWidth(
        item.lines,
        metrics,
        area.width - PAD_X * 2,
        rowHeight,
      );
      const frameHeight = rowHeight * GRID_ROWS;
      const { lineHeight } = layoutMushafPage(item.lines, metrics, textWidth);
      const surahTitle = surahTitleForPage(pageNumber, item.lines);

      // The page frame is centered on screen. Pages with fewer than 15 lines
      // (the opening pages) sit in the middle of the grid.
      return (
        <View
          style={{
            width: area.width,
            height: area.height,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View
            testID={`mushaf-page-${pageNumber}`}
            style={{
              width: textWidth,
              height: frameHeight,
              justifyContent: item.lines.length >= GRID_ROWS ? "space-evenly" : "center",
            }}
          >
            <MushafPageLines
              lines={item.lines}
              metrics={metrics}
              width={textWidth}
              fontFamily={getMushafFontFamily(pageNumber)}
              color={INK}
              renderSurahName={() =>
                surahTitle ? (
                  // The Mushaf page is Arabic in every interface language.
                  <SurahHeader title={surahTitle} width={textWidth} height={lineHeight} />
                ) : null
              }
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
    },
    [area, selectedPageIndex],
  );

  let body;
  if (!fontsLoaded && !fontError) {
    body = (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator color={ACCENT} />
      </View>
    );
  } else if (fontError) {
    body = (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 24 }}>
        <Text style={{ color: INK, textAlign: "center" }}>
          {isAr ? "تعذّر تحميل خطوط المصحف" : "Could not load the Mushaf fonts"}
        </Text>
        <Text style={{ color: ACCENT, marginTop: 8, textAlign: "center" }}>{String(fontError)}</Text>
      </View>
    );
  } else {
    body = area ? (
      <MushafPager
        pageCount={TOTAL_MUSHAF_PAGES}
        selectedIndex={selectedPageIndex}
        onSelectedIndexChange={handleSelectedIndexChange}
        renderPage={renderPage}
      />
    ) : null;
  }

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: PAGE_BACKGROUND,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <View
        style={{
          height: HEADER_HEIGHT,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 8,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isAr ? "رجوع إلى قارئ القرآن" : "Back to Quran reader"}
          onPress={() => router.replace("/quran")}
          hitSlop={10}
          style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center" }}
        >
          <Ionicons name="arrow-forward" size={20} color={ACCENT} />
        </Pressable>
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isAr ? "الصفحة السابقة" : "Previous page"}
            onPress={() => setPageNumber(selectedPageNumber - 1)}
            disabled={selectedPageNumber <= 1}
            style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center", opacity: selectedPageNumber <= 1 ? 0.35 : 1 }}
          >
            <Ionicons name="chevron-back" size={18} color={ACCENT} />
          </Pressable>
          <TextInput
            testID="mushaf-page-jump"
            value={jumpText}
            onChangeText={setJumpText}
            onSubmitEditing={jumpToTypedPage}
            onBlur={() => setJumpText(String(selectedPageNumber))}
            keyboardType="number-pad"
            inputMode="numeric"
            maxLength={3}
            selectTextOnFocus
            accessibilityLabel={isAr ? "رقم صفحة المصحف" : "Mushaf page number"}
            style={{
              width: 54,
              height: 34,
              borderBottomWidth: 1,
              borderBottomColor: ACCENT,
              color: ACCENT,
              textAlign: "center",
              fontSize: 13,
              fontWeight: "600",
              writingDirection: "ltr",
            }}
          />
          <Text testID="mushaf-page-number" style={{ color: ACCENT, fontSize: 13, fontWeight: "600", marginStart: 6 }}>
            {`/ ${TOTAL_MUSHAF_PAGES}`}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isAr ? "الصفحة التالية" : "Next page"}
            onPress={() => setPageNumber(selectedPageNumber + 1)}
            disabled={selectedPageNumber >= TOTAL_MUSHAF_PAGES}
            style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center", opacity: selectedPageNumber >= TOTAL_MUSHAF_PAGES ? 0.35 : 1 }}
          >
            <Ionicons name="chevron-forward" size={18} color={ACCENT} />
          </Pressable>
        </View>
        <View style={{ width: 36 }} />
      </View>

      <View
        style={{ flex: 1 }}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setArea((previous) =>
            previous && previous.width === width && previous.height === height
              ? previous
              : { width, height },
          );
        }}
      >
        {body}
      </View>
    </View>
  );
}

export default function MushafPagePreviewScreen() {
  return (
    <AuthGuard>
      <MushafPagePreview />
    </AuthGuard>
  );
}
