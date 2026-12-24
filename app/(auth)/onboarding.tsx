import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { useState } from "react";
import { Image, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { PrimaryButton } from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";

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
    bodyEn: "Choose a reading rhythm that feels possible, then return to it one day at a time.",
  },
  {
    code: "02",
    icon: "people-outline",
    titleAr: "رفقة تعينك على القراءة",
    titleEn: "Reading with friends",
    bodyAr: "المجموعات الخاصة تمنحك أُنس الصحبة دون أن تتحول إلى منافسة.",
    bodyEn: "Private groups give your habit a gentle sense of company without turning it into a competition.",
  },
  {
    code: "03",
    icon: "sparkles-outline",
    titleAr: "ثبات يدوم معاً",
    titleEn: "Consistency together",
    bodyAr: "الخطوات الصغيرة المستمرة تصبح أسهل حين يواظب من حولك معك.",
    bodyEn: "Small, steady actions become easier when the people around you are trying too.",
  },
];

export default function OnboardingScreen() {
  const [index, setIndex] = useState(0);
  const { language } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const slide = slides[index];

  return (
    <AppScreen>
      <View className="flex-1 justify-between gap-10 py-6">
        <View className="gap-8">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2.5">
              <Image
                source={logoIcon}
                className="h-9 w-9"
                resizeMode="contain"
                accessibilityLabel="WIRD"
              />
              <Text className="text-xs font-bold uppercase tracking-[2.5px] text-primary">
                {isAr ? `وِرد / ${slide.code}` : `WIRD / ${slide.code}`}
              </Text>
            </View>
            <Link
              href="/(auth)/welcome"
              className="text-sm font-bold text-muted"
            >
              {isAr ? "تخطّي" : "Skip"}
            </Link>
          </View>

          <View
            style={{
              backgroundColor: colors.primary,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 14 },
              shadowOpacity: 0.22,
              shadowRadius: 28,
              elevation: 8,
            }}
            className="h-60 items-center justify-center rounded-[40px]"
          >
            <View
              style={{
                backgroundColor: `${colors.accent}2E`,
                borderColor: `${colors.accent}55`,
                borderWidth: 1,
              }}
              className="h-28 w-28 items-center justify-center rounded-[32px]"
            >
              <Ionicons name={slide.icon} size={52} color={colors.background} />
            </View>
          </View>

          <View className="gap-3">
            <Text className="text-4xl font-bold leading-tight text-foreground">
              {isAr ? slide.titleAr : slide.titleEn}
            </Text>
            <Text className="text-base leading-7 text-muted">
              {isAr ? slide.bodyAr : slide.bodyEn}
            </Text>
          </View>
        </View>

        <View className="gap-4">
          <View className="flex-row gap-2">
            {slides.map((_, dot) => (
              <View
                key={dot}
                style={{
                  backgroundColor:
                    dot === index ? colors.primary : colors.border,
                }}
                className="h-2 flex-1 rounded-full"
              />
            ))}
          </View>

          {index < slides.length - 1 ? (
            <PrimaryButton
              title={isAr ? "متابعة" : "Continue"}
              onPress={() => setIndex((value) => value + 1)}
            />
          ) : (
            <Link
              href="/(auth)/register"
              className="rounded-2xl bg-primary p-4 text-center text-[15px] font-bold text-background"
            >
              {isAr ? "ابدأ الآن" : "Get started"}
            </Link>
          )}
        </View>
      </View>
    </AppScreen>
  );
}
