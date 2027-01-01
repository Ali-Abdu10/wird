import Constants from "expo-constants";
import { Image, Text, View } from "react-native";

import { Badge, Card, Screen, ScreenHeader } from "@/components/ui";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { spacing, typography } from "@/theme";

const logoIcon = require("@/assets/images/wird-logo-mark.png");

export default function AboutScreen() {
  const colors = useColors();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const version = Constants.expoConfig?.version ?? "1.0.0";
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  return (
    <Screen>
      <View style={{ gap: spacing.xxl }}>
        <ScreenHeader
          showBack
          eyebrow={isAr ? "معلومات التطبيق" : "About the app"}
          title={isAr ? "عن تطبيق وِرد" : "About WIRD"}
        />

        <Card
          style={{
            alignItems: "center",
            gap: spacing.md,
            paddingVertical: spacing.section,
          }}
        >
          <Image
            source={logoIcon}
            style={{ width: 80, height: 80 }}
            resizeMode="contain"
            accessibilityLabel="WIRD"
          />
          <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
            {isAr ? "وِرد | WIRD" : "WIRD | وِرد"}
          </Text>
          <Badge
            label={isAr ? `الإصدار ${version}` : `Version ${version}`}
            tone="primary"
          />
          <Text
            style={[
              typography.body,
              { maxWidth: 300, textAlign: "center", color: colors.textSecondary },
            ]}
          >
            {isAr
              ? "مساحة هادئة وخاصة للمواظبة على وردك اليومي من القرآن الكريم مع من تحب، بلا منافسة ولا ضجيج."
              : "A calm, private space to stay steady with your daily Quran wird alongside people you trust — with rhythm, never competition."}
          </Text>
        </Card>

        <Card style={{ gap: spacing.sm + 2 }}>
          <Text
            style={[
              typography.cardTitle,
              { color: colors.textPrimary, textAlign, writingDirection },
            ]}
          >
            {isAr ? "مصدر النص القرآني" : "Quran text source"}
          </Text>
          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, textAlign, writingDirection },
            ]}
          >
            {isAr
              ? "صفحات المصحف بتخطيط وخطوط مصحف المدينة (KFGQPC V1، طبعة 1405هـ) من مكتبة QUL. وأسماء السور ونص الآيات في الفهرس من الرسم العثماني (الإصدار 1.1) لمشروع تنزيل (Tanzil Project)، مُتحقّق منه ببصمة SHA-256 دون تعديل."
              : "Mushaf pages use the Madani Mushaf layout and fonts (KFGQPC V1, 1405H print) from QUL. Surah names and the ayah text in the index come from the Tanzil Project Uthmani edition (v1.1), verified against its SHA-256 checksum without changes."}
          </Text>
        </Card>
      </View>
    </Screen>
  );
}
