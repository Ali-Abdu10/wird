import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthGuard } from "@/components/auth-guard";
import { MushafPageLines } from "@/components/quran/mushaf-page-lines";
import { MushafPager } from "@/components/quran/mushaf-pager";
import { useLocalization } from "@/lib/localization-provider";
import { layoutMushafPage, type MushafLine, type MushafFontMetrics } from "@/lib/quran/mushaf-layout";

import fontMetricsPageOne from "../../assets/quran/mushaf-poc/font-metrics-p1.json";
import fontMetricsPageTwo from "../../assets/quran/mushaf-poc/font-metrics-p2.json";
import fontMetricsPageThree from "../../assets/quran/mushaf-poc/font-metrics-p3.json";
import pageOne from "../../assets/quran/mushaf-poc/page-1.json";
import pageTwo from "../../assets/quran/mushaf-poc/page-2.json";
import pageThree from "../../assets/quran/mushaf-poc/page-3.json";

/** KFGQPC V1 Madani Mushaf: every page is a grid of 15 lines. */
const GRID_ROWS = 15;
/** Small margins so glyphs at the screen edge are never clipped. */
const PAD_X = 6;
const PAD_Y = 6;
const HEADER_HEIGHT = 44;

const PAGE_BACKGROUND = "#FBFAF5";
const INK = "#1F1F1F";
const ACCENT = "#263B31";

const PREVIEW_PAGES = [
  {
    pageNumber: 1,
    data: pageOne,
    metrics: fontMetricsPageOne,
    fontFamily: "MushafPageOne",
    surahName: { ar: "سُورَةُ الْفَاتِحَةِ", en: "Al-Fatihah" },
  },
  {
    pageNumber: 2,
    data: pageTwo,
    metrics: fontMetricsPageTwo,
    fontFamily: "MushafPageTwo",
    surahName: { ar: "سُورَةُ الْبَقَرَةِ", en: "Al-Baqarah" },
  },
  {
    pageNumber: 3,
    data: pageThree,
    metrics: fontMetricsPageThree,
    fontFamily: "MushafPageThree",
    surahName: null,
  },
] as const;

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
  const [area, setArea] = useState<{ width: number; height: number } | null>(null);

  const [fontsLoaded, fontError] = useFonts({
    MushafPageOne: require("../../assets/quran/mushaf-poc/fonts/p1.ttf"),
    MushafPageTwo: require("../../assets/quran/mushaf-poc/fonts/p2.ttf"),
    MushafPageThree: require("../../assets/quran/mushaf-poc/fonts/p3.ttf"),
  });

  const selectedPage = PREVIEW_PAGES[selectedPageIndex];

  const renderPage = useCallback(
    (index: number) => {
      if (!area) return null;
      const item = PREVIEW_PAGES[index];
      const rowHeight = (area.height - PAD_Y * 2) / GRID_ROWS;
      const textWidth = fitTextWidth(
        item.data.lines,
        item.metrics,
        area.width - PAD_X * 2,
        rowHeight,
      );
      const frameHeight = rowHeight * GRID_ROWS;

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
            testID={`mushaf-page-${item.pageNumber}`}
            style={{
              width: textWidth,
              height: frameHeight,
              justifyContent: item.data.lines.length >= GRID_ROWS ? "space-evenly" : "center",
            }}
          >
            <MushafPageLines
              lines={item.data.lines}
              metrics={item.metrics}
              width={textWidth}
              fontFamily={item.fontFamily}
              color={INK}
              renderSurahName={() => (
                <View style={{ alignItems: "center", justifyContent: "center" }}>
                  <Text
                    style={{
                      color: ACCENT,
                      fontSize: Math.min(24, textWidth * 0.055),
                      fontWeight: "700",
                      textAlign: "center",
                    }}
                  >
                    {item.surahName ? (isAr ? item.surahName.ar : item.surahName.en) : ""}
                  </Text>
                </View>
              )}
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
    [area, isAr],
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
        pageCount={PREVIEW_PAGES.length}
        selectedIndex={selectedPageIndex}
        onSelectedIndexChange={setSelectedPageIndex}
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
        <Text
          testID="mushaf-page-number"
          style={{ flex: 1, textAlign: "center", color: ACCENT, fontSize: 13, fontWeight: "600" }}
        >
          {`${selectedPage.pageNumber} / ${PREVIEW_PAGES.length}`}
        </Text>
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
