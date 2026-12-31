import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { spacing, typography } from "@/theme";

import pageData from "../../assets/quran/mushaf-poc/page-1.json";

type MushafGlyph = { location: string; text: string };
type MushafLine = {
  lineNumber: number;
  type: "ayah" | "surah_name" | "basmallah";
  centered: boolean;
  surahNumber: number | "";
  glyphs: MushafGlyph[];
};
type MushafPage = {
  source: string;
  page: number;
  linesPerPage: number;
  fontAsset: string;
  lineCount: number;
  lines: MushafLine[];
};

const page = pageData as MushafPage;
const MAX_GLYPH_FONT_SIZE = 32;
const MIN_GLYPH_FONT_SIZE = 17;
const PAGE_HEIGHT_RATIO = 1.42;

function MeasuredMushafLine({
  line,
  availableWidth,
  colors,
}: {
  line: MushafLine;
  availableWidth: number;
  colors: ReturnType<typeof useColors>;
}) {
  const glyphText = line.glyphs.map((glyph) => glyph.text).join(" ");
  const [fontSize, setFontSize] = useState(MAX_GLYPH_FONT_SIZE);
  const [doesNotFit, setDoesNotFit] = useState(false);
  const measurementHandled = useRef(false);

  useEffect(() => {
    measurementHandled.current = false;
    setFontSize(MAX_GLYPH_FONT_SIZE);
    setDoesNotFit(false);
  }, [glyphText, availableWidth]);

  return (
    <View
      style={{
        width: "100%",
        minHeight: MAX_GLYPH_FONT_SIZE * 1.55,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      <Text
        accessible={false}
        allowFontScaling={false}
        onTextLayout={(event) => {
          if (measurementHandled.current) return;
          const measuredWidth = event.nativeEvent.lines[0]?.width;
          if (!measuredWidth || !Number.isFinite(measuredWidth)) return;

          measurementHandled.current = true;
          const fittedSize =
            measuredWidth <= availableWidth
              ? MAX_GLYPH_FONT_SIZE
              : MAX_GLYPH_FONT_SIZE * (availableWidth / measuredWidth);
          const nextSize = Math.min(
            MAX_GLYPH_FONT_SIZE,
            Math.max(MIN_GLYPH_FONT_SIZE, fittedSize),
          );

          setFontSize(nextSize);
          setDoesNotFit(
            measuredWidth * (nextSize / MAX_GLYPH_FONT_SIZE) > availableWidth + 1,
          );
        }}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: 10000,
          opacity: 0,
          fontFamily: "MushafPageOne",
          fontSize: MAX_GLYPH_FONT_SIZE,
          lineHeight: MAX_GLYPH_FONT_SIZE * 1.5,
          writingDirection: "rtl",
          includeFontPadding: false,
        }}
      >
        {glyphText}
      </Text>

      <Text
        selectable
        allowFontScaling={false}
        numberOfLines={1}
        ellipsizeMode="clip"
        style={{
          width: "100%",
          color: colors.textPrimary,
          fontFamily: "MushafPageOne",
          fontSize,
          lineHeight: fontSize * 1.55,
          textAlign: line.centered ? "center" : "right",
          writingDirection: "rtl",
          includeFontPadding: false,
        }}
      >
        {glyphText}
      </Text>
      {doesNotFit ? (
        <Text
          style={{
            color: "#B45309",
            fontSize: 10,
            textAlign: "center",
            marginTop: 2,
          }}
        >
          تعذّر احتواء هذا السطر دون قص — يلزم فحص قياس الخط
        </Text>
      ) : null}
    </View>
  );
}

function MushafPagePreview() {
  const colors = useColors();
  const { language, isRTL } = useLocalization();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isAr = language === "ar";
  const [fontsLoaded, fontError] = useFonts({
    MushafPageOne: require("../../assets/quran/mushaf-poc/fonts/p1.ttf"),
  });

  const pageWidth = Math.max(280, Math.min(width - 32, 480));
  const pageHeight = pageWidth * PAGE_HEIGHT_RATIO;
  const pageHorizontalPadding = pageWidth * 0.075;
  const textWidth = pageWidth - 14 - (pageHorizontalPadding - 5) * 2;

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
          <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={20} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[typography.bodyStrong, { color: colors.textPrimary }]}>
            {isAr ? "معاينة صفحة المصحف" : "Mushaf page preview"}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {isAr ? "إثبات عرض · الصفحة ١" : "Rendering proof · Page 1"}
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
          <Text style={[typography.caption, { color: colors.textSecondary }]}>1 / 604</Text>
        </View>
      </View>

      <ScrollView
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
            <Text style={[typography.caption, { color: colors.textSecondary, marginTop: spacing.md }]}>
              {isAr ? "جارٍ تحميل خط المصحف…" : "Loading Mushaf font…"}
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
              {isAr ? "تعذّر تحميل خط المصحف" : "Could not load the Mushaf font"}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary, marginTop: spacing.xs }]}>
              {String(fontError)}
            </Text>
          </View>
        ) : (
          <View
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
              }}
            >
              {page.lines.map((line) => {
                if (line.type === "surah_name") {
                  return (
                    <View
                      key={line.lineNumber}
                      style={{
                        minHeight: MAX_GLYPH_FONT_SIZE * 1.7,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={{
                          color: "#263B31",
                          fontSize: Math.min(24, pageWidth * 0.055),
                          fontWeight: "700",
                          textAlign: "center",
                        }}
                      >
                        {isAr ? "سُورَةُ الْفَاتِحَةِ" : "Al-Fatihah"}
                      </Text>
                    </View>
                  );
                }

                return (
                  <MeasuredMushafLine
                    key={line.lineNumber}
                    line={line}
                    availableWidth={textWidth}
                    colors={colors}
                  />
                );
              })}
            </View>
          </View>
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/quran/mushaf-glyph-audit")}
          style={{
            width: "100%",
            maxWidth: 480,
            paddingVertical: spacing.md,
            paddingHorizontal: spacing.lg,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            alignItems: "center",
          }}
        >
          <Text style={[typography.bodyStrong, { color: colors.textPrimary }]}>
            فتح تدقيق Glyph منفرد
          </Text>
        </Pressable>

        <View style={{ width: "100%", maxWidth: 480, gap: spacing.xs }}>
          <Text style={[typography.caption, { color: colors.textSecondary, textAlign: "center" }]}>
            {isAr
              ? `مصدر التخطيط: QUL KFGQPC V1 · ${page.lineCount} أسطر · 36 رمز كلمة`
              : `Layout: QUL KFGQPC V1 · ${page.lineCount} lines · 36 word glyphs`}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary, textAlign: "center" }]}>
            {isAr
              ? "قياس تجريبي لكل سطر على حدة؛ يلزم التحقق بصرياً على Android والويب."
              : "Per-line fit measurement; visual verification on Android and web is still required."}
          </Text>
        </View>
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
