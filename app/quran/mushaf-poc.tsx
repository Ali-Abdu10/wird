import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import { useRouter } from "expo-router";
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

import fontMetrics from "../../assets/quran/mushaf-poc/font-metrics-p1.json";
import page from "../../assets/quran/mushaf-poc/page-1.json";

const PAGE_HEIGHT_RATIO = 1.42;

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
  // Page width minus both borders (2 + 1), the outer padding (5) and the inner padding.
  const textWidth = pageWidth - 16 - (pageHorizontalPadding - 5) * 2;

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
                lines={page.lines}
                metrics={fontMetrics}
                width={textWidth}
                fontFamily="MushafPageOne"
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
                      {isAr ? "سُورَةُ الْفَاتِحَةِ" : "Al-Fatihah"}
                    </Text>
                  </View>
                )}
              />
            </View>
          </View>
        )}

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
