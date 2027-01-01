import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
  useWindowDimensions,
  type ListRenderItemInfo,
} from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { MushafPageLines } from "@/components/quran/mushaf-page-lines";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { spacing, typography } from "@/theme";

import fontMetricsPageOne from "../../assets/quran/mushaf-poc/font-metrics-p1.json";
import fontMetricsPageTwo from "../../assets/quran/mushaf-poc/font-metrics-p2.json";
import fontMetricsPageThree from "../../assets/quran/mushaf-poc/font-metrics-p3.json";
import pageOne from "../../assets/quran/mushaf-poc/page-1.json";
import pageTwo from "../../assets/quran/mushaf-poc/page-2.json";
import pageThree from "../../assets/quran/mushaf-poc/page-3.json";

const PAGE_HEIGHT_RATIO = 1.42;
const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 65 };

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

// Keep the Mushaf reading order fixed: page 1 starts on the right,
// regardless of the app's interface language.
const PAGES_IN_READING_LAYOUT = [...PREVIEW_PAGES].reverse();

function MushafPagePreview() {
  const colors = useColors();
  const { language, isRTL } = useLocalization();
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const isAr = language === "ar";
  const [selectedPageIndex, setSelectedPageIndex] = useState(0);

  const [fontsLoaded, fontError] = useFonts({
    MushafPageOne: require("../../assets/quran/mushaf-poc/fonts/p1.ttf"),
    MushafPageTwo: require("../../assets/quran/mushaf-poc/fonts/p2.ttf"),
    MushafPageThree: require("../../assets/quran/mushaf-poc/fonts/p3.ttf"),
  });

  // Every item uses the same viewport and the same page frame dimensions.
  const pageWidth = Math.max(280, Math.min(width - 32, 480));
  const pageHeight = pageWidth * PAGE_HEIGHT_RATIO;
  const pageHorizontalPadding = pageWidth * 0.075;
  const textWidth = pageWidth - 16 - (pageHorizontalPadding - 5) * 2;
  const selectedPage = PREVIEW_PAGES[selectedPageIndex];

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: Array<{ isViewable: boolean; index?: number | null }> }) => {
      const visiblePage = viewableItems.find(
        (item) => item.isViewable && typeof item.index === "number",
      );
      if (typeof visiblePage?.index === "number") {
        setSelectedPageIndex(PREVIEW_PAGES.length - 1 - visiblePage.index);
      }
    },
    [],
  );

  const renderPage = useCallback(
    ({ item }: ListRenderItemInfo<(typeof PREVIEW_PAGES)[number]>) => (
      <View
        style={{
          width,
          minHeight: Math.max(height - 76, pageHeight + spacing.xxl * 2),
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.lg,
        }}
      >
        <View
          testID={`mushaf-page-${item.pageNumber}`}
          style={{
            width: pageWidth,
            height: pageHeight,
            padding: 5,
            borderWidth: 2,
            borderColor: "#B88950",
            backgroundColor: "#FBFAF5",
            shadowColor: "#000000",
            shadowOpacity: 0.08,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 5 },
            elevation: 3,
          }}
        >
          <View
            style={{
              flex: 1,
              borderWidth: 1,
              borderColor: "#D8C7A9",
              paddingHorizontal: pageHorizontalPadding - 5,
              paddingVertical: pageHeight * 0.065,
              justifyContent: "space-evenly",
              overflow: "hidden",
            }}
          >
            <MushafPageLines
              lines={item.data.lines}
              metrics={item.metrics}
              width={textWidth}
              fontFamily={item.fontFamily}
              color="#1F1F1F"
              renderSurahName={() => (
                <View style={{ alignItems: "center", justifyContent: "center" }}>
                  <Text
                    style={{
                      color: "#263B31",
                      fontSize: Math.min(24, pageWidth * 0.055),
                      fontWeight: "700",
                      textAlign: "center",
                    }}
                  >
                    {item.surahName
                      ? isAr
                        ? item.surahName.ar
                        : item.surahName.en
                      : ""}
                  </Text>
                </View>
              )}
              renderBasmallah={() => (
                <Text
                  style={{
                    color: "#263B31",
                    fontSize: Math.min(19, pageWidth * 0.043),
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
      </View>
    ),
    [height, isAr, pageHeight, pageHorizontalPadding, pageWidth, textWidth, width],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          minHeight: 58,
          paddingHorizontal: spacing.lg,
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isAr ? "رجوع إلى قارئ القرآن" : "Back to Quran reader"}
          onPress={() => router.replace("/quran")}
          hitSlop={10}
          style={{
            width: 42,
            height: 42,
            borderRadius: 14,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Ionicons
            name={isRTL ? "arrow-forward" : "arrow-back"}
            size={20}
            color={colors.textPrimary}
          />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={[typography.bodyStrong, { color: colors.textPrimary }]}>
            {isAr ? "معاينة صفحات المصحف" : "Mushaf page preview"}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {isAr
              ? `اسحب للتقليب · الصفحة ${selectedPage.pageNumber}`
              : `Swipe to turn · Page ${selectedPage.pageNumber}`}
          </Text>
        </View>

        <View
          style={{
            paddingHorizontal: 11,
            paddingVertical: 6,
            borderRadius: 20,
            backgroundColor: colors.surfaceSecondary,
          }}
        >
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {selectedPage.pageNumber} / 3
          </Text>
        </View>
      </View>

      {!fontsLoaded && !fontError ? (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator color={colors.primary} />
          <Text
            style={[
              typography.caption,
              { color: colors.textSecondary, marginTop: spacing.md },
            ]}
          >
            {isAr ? "جارٍ تحميل خطوط المصحف…" : "Loading Mushaf fonts…"}
          </Text>
        </View>
      ) : fontError ? (
        <View
          style={{
            margin: spacing.lg,
            padding: spacing.lg,
            borderRadius: 16,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={[typography.bodyStrong, { color: colors.textPrimary }]}>
            {isAr ? "تعذّر تحميل خطوط المصحف" : "Could not load the Mushaf fonts"}
          </Text>
          <Text
            style={[
              typography.caption,
              { color: colors.textSecondary, marginTop: spacing.xs },
            ]}
          >
            {String(fontError)}
          </Text>
        </View>
      ) : (
        <FlatList
          data={PAGES_IN_READING_LAYOUT}
          keyExtractor={(item) => String(item.pageNumber)}
          renderItem={renderPage}
          horizontal
          pagingEnabled
          initialScrollIndex={PAGES_IN_READING_LAYOUT.length - 1}
          showsHorizontalScrollIndicator={false}
          bounces={false}
          overScrollMode="never"
          decelerationRate="fast"
          viewabilityConfig={VIEWABILITY_CONFIG}
          onViewableItemsChanged={onViewableItemsChanged}
          initialNumToRender={3}
          windowSize={3}
          getItemLayout={(_, index) => ({
            length: width,
            offset: width * index,
            index,
          })}
        />
      )}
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
