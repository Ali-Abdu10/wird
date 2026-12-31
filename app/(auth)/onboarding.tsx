import { Ionicons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";

import { Card, PrimaryButton, Screen } from "@/components/ui";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { radii, spacing, typography } from "@/theme";

const logoIcon = require("@/assets/images/wird-logo-mark.png");

type Slide = {
  code: string;
  icon: keyof typeof Ionicons.glyphMap;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
};

const slides: Slide[] = [
  {
    code: "01",
    icon: "book-outline",
    titleAr: "وردك اليومي الشخصي",
    titleEn: "Your personal daily wird",
    bodyAr: "اختر وتيرة قراءة تلائم يومك، ثم عُد إليها يوماً بعد يوم بهدوء.",
    bodyEn:
      "Choose a reading rhythm that feels possible, then return to it one day at a time.",
  },
  {
    code: "02",
    icon: "people-outline",
    titleAr: "رفقة تعينك على القراءة",
    titleEn: "Reading with friends",
    bodyAr: "المجموعات الخاصة تمنحك أُنس الصحبة دون أن تتحول إلى منافسة.",
    bodyEn:
      "Private groups give your habit a gentle sense of company without turning it into a competition.",
  },
  {
    code: "03",
    icon: "sparkles-outline",
    titleAr: "ثبات يدوم معاً",
    titleEn: "Consistency together",
    bodyAr: "الخطوات الصغيرة المستمرة تصبح أسهل حين يواظب من حولك معك.",
    bodyEn:
      "Small, steady actions become easier when the people around you are trying too.",
  },
];

export default function OnboardingScreen() {
  const [index, setIndex] = useState(0);
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const slide = slides[index];
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  return (
    <Screen>
      <View
        style={{
          flex: 1,
          justifyContent: "space-between",
          gap: spacing.section,
          paddingVertical: spacing.lg,
        }}
      >
        <View style={{ gap: spacing.section }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.sm + 2,
              }}
            >
              <Image
                source={logoIcon}
                style={{ width: 36, height: 36 }}
                resizeMode="contain"
                accessibilityLabel="WIRD"
              />
              <Text
                style={[
                  typography.eyebrow,
                  {
                    color: colors.primaryText,
                    letterSpacing: isRTL ? 0 : 2,
                    textTransform: isRTL ? "none" : "uppercase",
                  },
                ]}
              >
                {isAr ? `وِرد / ${slide.code}` : `WIRD / ${slide.code}`}
              </Text>
            </View>
            <Link href="/(auth)/welcome" asChild>
              <Pressable accessibilityRole="link" hitSlop={8}>
                <Text style={[typography.label, { color: colors.textSecondary }]}>
                  {isAr ? "تخطّي" : "Skip"}
                </Text>
              </Pressable>
            </Link>
          </View>

          <Card
            style={{
              height: 220,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <View
              style={{
                width: 96,
                height: 96,
                borderRadius: radii.modal,
                backgroundColor: colors.surfaceSecondary,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name={slide.icon} size={44} color={colors.primaryText} />
            </View>
          </Card>

          <View style={{ gap: spacing.md }}>
            <Text
              style={[
                typography.display,
                { color: colors.textPrimary, textAlign, writingDirection },
              ]}
            >
              {isAr ? slide.titleAr : slide.titleEn}
            </Text>
            <Text
              style={[
                typography.body,
                { color: colors.textSecondary, textAlign, writingDirection },
              ]}
            >
              {isAr ? slide.bodyAr : slide.bodyEn}
            </Text>
          </View>
        </View>

        <View style={{ gap: spacing.lg }}>
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            {slides.map((_, dot) => (
              <View
                key={dot}
                style={{
                  flex: 1,
                  height: 6,
                  borderRadius: radii.pill,
                  backgroundColor: dot === index ? colors.primary : colors.sage,
                }}
              />
            ))}
          </View>

          {index < slides.length - 1 ? (
            <PrimaryButton
              title={isAr ? "متابعة" : "Continue"}
              onPress={() => setIndex((value) => value + 1)}
            />
          ) : (
            <PrimaryButton
              title={isAr ? "ابدأ الآن" : "Get started"}
              onPress={() => router.push("/(auth)/register" as never)}
            />
          )}
        </View>
      </View>
    </Screen>
  );
}
