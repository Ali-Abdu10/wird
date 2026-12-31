import { useFonts } from "expo-font";
import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { useColors } from "@/hooks/use-colors";
import { spacing, typography } from "@/theme";

import pageData from "../../assets/quran/mushaf-poc/page-1.json";

type MushafGlyph = { location: string; text: string };
type MushafLine = {
  lineNumber: number;
  type: "ayah" | "surah_name" | "basmallah";
  centered: boolean;
  glyphs: MushafGlyph[];
};
type MushafPage = { page: number; lineCount: number; lines: MushafLine[] };

const page = pageData as MushafPage;

function GlyphCard({ glyph, index }: { glyph: MushafGlyph; index: number }) {
  const colors = useColors();
  const codepoints = Array.from(glyph.text)
    .map((char) => `U+${char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`)
    .join(" ");

  return (
    <View
      style={{
        minWidth: 76,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 10,
        backgroundColor: colors.surface,
        alignItems: "center",
        gap: 3,
      }}
    >
      <Text style={[typography.caption, { color: colors.textSecondary }]}>
        #{index + 1} · {glyph.location}
      </Text>
      <Text
        allowFontScaling={false}
        style={{
          color: colors.textPrimary,
          fontFamily: "MushafPageOne",
          fontSize: 34,
          lineHeight: 52,
          writingDirection: "ltr",
          textAlign: "center",
          includeFontPadding: false,
        }}
      >
        {glyph.text}
      </Text>
      <Text style={[typography.caption, { color: colors.textSecondary, fontSize: 9 }]}>
        {codepoints}
      </Text>
    </View>
  );
}

function MushafGlyphAuditScreen() {
  const colors = useColors();
  const router = useRouter();
  const [fontsLoaded, fontError] = useFonts({
    MushafPageOne: require("../../assets/quran/mushaf-poc/fonts/p1.ttf"),
  });

  const allGlyphs = page.lines.flatMap((line) =>
    line.glyphs.map((glyph) => ({ ...glyph, lineNumber: line.lineNumber })),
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
          accessibilityLabel="Back to Mushaf preview"
          onPress={() => router.replace("/quran/mushaf-poc")}
          style={{
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            borderRadius: 12,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={{ color: colors.textPrimary }}>رجوع</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[typography.bodyStrong, { color: colors.textPrimary }]}>
            تدقيق رموز المصحف منفردة
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            الصفحة ١ · {allGlyphs.length} رمزًا · كل Glyph في عنصر مستقل
          </Text>
        </View>
      </View>

      {!fontsLoaded && !fontError ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={colors.primary} />
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: spacing.md }]}>
            جارٍ تحميل خط المصحف…
          </Text>
        </View>
      ) : fontError ? (
        <View style={{ padding: spacing.lg }}>
          <Text style={{ color: colors.textPrimary }}>تعذّر تحميل الخط: {String(fontError)}</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{
            padding: spacing.md,
            gap: spacing.lg,
          }}
          showsVerticalScrollIndicator
        >
          <View
            style={{
              padding: spacing.md,
              borderRadius: 12,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              gap: spacing.xs,
            }}
          >
            <Text style={[typography.bodyStrong, { color: colors.textPrimary }]}>
              طريقة الاختبار
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              كل رمز معروض داخل Text مستقل لمنع اختلاطه بالرموز المجاورة. قارن شكل كل رمز بالكلمة المقابلة في صورة مصحف المدينة. رقم الرمز وموقعه ورمزه Unicode ظاهرة أسفله.
            </Text>
          </View>

          {page.lines.map((line) => (
            <View key={line.lineNumber} style={{ gap: spacing.sm }}>
              <Text style={[typography.bodyStrong, { color: colors.textPrimary }]}>
                السطر {line.lineNumber} · {line.type === "surah_name" ? "عنوان السورة" : "آيات"}
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
                {line.glyphs.map((glyph, index) => (
                  <GlyphCard
                    key={glyph.location}
                    glyph={glyph}
                    index={allGlyphs.findIndex((item) => item.location === glyph.location)}
                  />
                ))}
              </View>
              {line.glyphs.length > 0 ? (
                <View
                  style={{
                    padding: spacing.sm,
                    borderRadius: 10,
                    backgroundColor: colors.surfaceSecondary,
                    gap: spacing.xs,
                  }}
                >
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    معاينة السطر كاملًا (للمقارنة مع العرض المنفصل)
                  </Text>
                  <Text
                    allowFontScaling={false}
                    numberOfLines={1}
                    style={{
                      color: colors.textPrimary,
                      fontFamily: "MushafPageOne",
                      fontSize: 28,
                      lineHeight: 44,
                      textAlign: "center",
                      writingDirection: "rtl",
                      includeFontPadding: false,
                    }}
                  >
                    {line.glyphs.map((glyph) => glyph.text).join(" ")}
                  </Text>
                </View>
              ) : null}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

export default function MushafGlyphAuditRoute() {
  return (
    <AuthGuard>
      <MushafGlyphAuditScreen />
    </AuthGuard>
  );
}
