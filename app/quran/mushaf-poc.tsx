import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";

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

function MushafPagePreview() {
  const colors = useColors();
  const { language, isRTL } = useLocalization();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isAr = language === "ar";
  const [fontsLoaded, fontError] = useFonts({
    MushafPageOne: require("../../assets/quran/mushaf-poc/fonts/p1.ttf"),
  });

  const glyphFontSize = Math.min(34, Math.max(23, width * 0.078));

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
          paddingHorizontal: spacing.lg,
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
              width: "100%",
              maxWidth: 430,
              minHeight: 510,
              paddingHorizontal: spacing.lg,
              paddingVertical: spacing.xl,
              borderRadius: 18,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              justifyContent: "center",
              gap: spacing.sm,
              shadowColor: "#000000",
              shadowOpacity: 0.06,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: 2,
            }}
          >
            {page.lines.map((line) => {
              if (line.type === "surah_name") {
                return (
                  <View
                    key={line.lineNumber}
                    style={{
                      minHeight: 54,
                      alignItems: "center",
                      justifyContent: "center",
                      marginBottom: spacing.sm,
                    }}
                  >
                    <Text
                      style={{
                        color: colors.textPrimary,
                        fontSize: 25,
                        fontWeight: "700",
                        textAlign: "center",
                      }}
                    >
                      {isAr ? "سُورَةُ الْفَاتِحَةِ" : "Al-Fatihah"}
                    </Text>
                  </View>
                );
              }

              const glyphText = line.glyphs.map((glyph) => glyph.text).join(" ");
              return (
                <View
                  key={line.lineNumber}
                  style={{
                    minHeight: glyphFontSize * 1.75,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text
                    selectable
                    allowFontScaling={false}
                    style={{
                      width: "100%",
                      color: colors.textPrimary,
                      fontFamily: "MushafPageOne",
                      fontSize: glyphFontSize,
                      lineHeight: glyphFontSize * 1.65,
                      textAlign: line.centered ? "center" : "right",
                      writingDirection: "rtl",
                      includeFontPadding: false,
                    }}
                  >
                    {glyphText}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        <View style={{ width: "100%", maxWidth: 430, gap: spacing.xs }}>
          <Text style={[typography.caption, { color: colors.textSecondary, textAlign: "center" }]}>
            {isAr
              ? `مصدر التخطيط: QUL KFGQPC V1 · ${page.lineCount} أسطر · 36 رمز كلمة`
              : `Layout: QUL KFGQPC V1 · ${page.lineCount} lines · 36 word glyphs`}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary, textAlign: "center" }]}>
            {isAr
              ? "هذه معاينة تقنية للصفحة الأولى وليست بعدُ تخطيطاً نهائياً مطابقاً للطباعة."
              : "Technical preview only; final print-accurate page geometry is not implemented yet."}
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
