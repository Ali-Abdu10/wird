import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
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

const PREVIEW_PAGES = [
  {
    pageNumber: 1,
    data: pageOne,
    metrics: fontMetricsPageOne,
    fontFamily: "MushafPageOne",
    fontAsset: require("../../assets/quran/mushaf-poc/fonts/p1.ttf"),
    surahName: { ar: "سُورَةُ الْفَاتِحَةِ", en: "Al-Fatihah" },
  },
  {
    pageNumber: 2,
    data: pageTwo,
    metrics: fontMetricsPageTwo,
    fontFamily: "MushafPageTwo",
    fontAsset: require("../../assets/quran/mushaf-poc/fonts/p2.ttf"),
    surahName: { ar: "سُورَةُ الْبَقَرَةِ", en: "Al-Baqarah" },
  },
  {
    pageNumber: 3,
    data: pageThree,
    metrics: fontMetricsPageThree,
    fontFamily: "MushafPageThree",
    fontAsset: require("../../assets/quran/mushaf-poc/fonts/p3.ttf"),
    surahName: null,
  },
] as const;

function MushafPagePreview() {
  const colors = useColors();
  const { language, isRTL } = useLocalization();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isAr = language === "ar";
  const [selectedPageIndex, setSelectedPageIndex] = useState(0);

  const [fontsLoaded, fontError] = useFonts({
    MushafPageOne: require("../../assets/quran/mushaf-poc/fonts/p1.ttf"),
    MushafPageTwo: require("../../assets/quran/mushaf-poc/fonts/p2.ttf"),
    MushafPageThree: require("../../assets/quran/mushaf-poc/fonts/p3.ttf"),
  });

  const selectedPage = PREVIEW_PAGES[selectedPageIndex];
  const pageWidth = Math.max(280, Math.min(width - 32, 480));
  const pageHeight = pageWidth * PAGE_HEIGHT_RATIO;
  const pageHorizontalPadding = pageWidth * 0.075;
  // Account for both page borders, the outer inset and the inner text padding.
  const textWidth = pageWidth - 16 - (pageHorizontalPadding - 5) * 2;

  const goToPage = (direction: -1 | 1) => {
    setSelectedPageIndex((current) =>
      Math.max(0, Math.min(PREVIEW_PAGES.length - 1, current + direction)),
    );
  };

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
              ? `اختبار العرض · الصفحة ${selectedPage.pageNumber}`
              : `Rendering proof · Page ${selectedPage.pageNumber}`}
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

      <ScrollView
        key={selectedPage.pageNumber}
        contentContainerStyle={{
          alignItems: "center",
          paddingHorizontal: spacing.md,
          paddingTop: spacing.lg,
          paddingBottom: spacing.xxl,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
      >
        {!fontsLoaded && !fontError ? (
          <View style={{ minHeight: 420, justifyContent: "center", alignItems: "center" }}>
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
              width: "100%",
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
          <View
            testID={`mushaf-page-${selectedPage.pageNumber}`}
            style={{
              width: pageWidth,
              minHeight: pageHeight,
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
              }}
            >
              <MushafPageLines
                lines={selectedPage.data.lines}
                metrics={selectedPage.metrics}
                width={textWidth}
                fontFamily={selectedPage.fontFamily}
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
                      {selectedPage.surahName
                        ? isAr
                          ? selectedPage.surahName.ar
                          : selectedPage.surahName.en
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
        )}

        <View
          style={{
            width: pageWidth,
            flexDirection: isRTL ? "row-reverse" : "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: spacing.md,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isAr ? "الصفحة السابقة" : "Previous page"}
            disabled={selectedPageIndex === 0}
            onPress={() => goToPage(-1)}
            style={{
              flex: 1,
              minHeight: 48,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              opacity: selectedPageIndex === 0 ? 0.45 : 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: spacing.xs,
            }}
          >
            <Ionicons
              name={isRTL ? "chevron-forward" : "chevron-back"}
              size={18}
              color={colors.textPrimary}
            />
            <Text style={[typography.bodyStrong, { color: colors.textPrimary }]}>
              {isAr ? "السابقة" : "Previous"}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isAr ? "الصفحة التالية" : "Next page"}
            disabled={selectedPageIndex === PREVIEW_PAGES.length - 1}
            onPress={() => goToPage(1)}
            style={{
              flex: 1,
              minHeight: 48,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.primary,
              backgroundColor: colors.primary,
              opacity: selectedPageIndex === PREVIEW_PAGES.length - 1 ? 0.45 : 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: spacing.xs,
            }}
          >
            <Text style={[typography.bodyStrong, { color: "#FFFFFF" }]}>
              {isAr ? "التالية" : "Next"}
            </Text>
            <Ionicons
              name={isRTL ? "chevron-back" : "chevron-forward"}
              size={18}
              color="#FFFFFF"
            />
          </Pressable>
        </View>

        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {isAr
            ? "هذه معاينة اختبارية للصفحات ١–٣ فقط"
            : "Preview scope: test pages 1–3 only"}
        </Text>
      </ScrollView>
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
