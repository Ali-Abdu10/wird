import Constants from "expo-constants";
import { router } from "expo-router";
import { Image, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { Card, IconButton, Pill } from "@/components/ui/wird-ui";
import { useLocalization } from "@/lib/localization-provider";

const logoIcon = require("@/assets/images/wird-logo-mark.png");

export default function AboutScreen() {
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const version = Constants.expoConfig?.version ?? "1.0.0";

  return (
    <AppScreen>
      <View className="gap-6">
        <View className="flex-row items-center gap-3">
          <IconButton
            icon={isRTL ? "arrow-forward" : "arrow-back"}
            accessibilityLabel={isAr ? "رجوع" : "Back"}
            onPress={() => router.back()}
          />
          <View className="flex-1 gap-0.5">
            <Text className="text-[11px] font-bold uppercase tracking-[2.5px] text-accent">
              {isAr ? "معلومات التطبيق" : "About the app"}
            </Text>
            <Text className="text-[26px] font-bold leading-[34px] tracking-[-0.4px] text-foreground">
              {isAr ? "عن تطبيق وِرد" : "About WIRD"}
            </Text>
          </View>
        </View>

        <Card variant="hero" className="items-center gap-3 py-8">
          <Image
            source={logoIcon}
            className="h-20 w-20"
            resizeMode="contain"
            accessibilityLabel="WIRD"
          />
          <Text className="text-[26px] font-bold leading-[34px] tracking-[-0.4px] text-foreground">
            {isAr ? "وِرد | WIRD" : "WIRD | وِرد"}
          </Text>
          <Pill label={isAr ? `الإصدار ${version}` : `Version ${version}`} tone="primary" />
          <Text className="max-w-xs text-center text-sm leading-6 text-muted">
            {isAr
              ? "مساحة هادئة وخاصة للمواظبة على وردك اليومي من القرآن الكريم مع من تحب، بلا منافسة ولا ضجيج."
              : "A calm, private space to stay steady with your daily Quran wird alongside people you trust — with rhythm, never competition."}
          </Text>
        </Card>

        <Card className="gap-3 p-5">
          <Text className="text-base font-bold text-foreground">
            {isAr ? "مصدر النص القرآني" : "Quran text source"}
          </Text>
          <Text className="text-sm leading-6 text-muted">
            {isAr
              ? "يعتمد التطبيق على نص القرآن الكريم بالرسم العثماني (الإصدار 1.1) من مشروع تنزيل (Tanzil Project)، ومُتحقّق منه ببصمة SHA-256 كاملة داخل المستودع دون تعديل."
              : "Bundled offline from the Tanzil Project Uthmani edition (v1.1), verified byte-for-byte against its published SHA-256 checksum (114 surahs, 6,236 ayahs)."}
          </Text>
        </Card>
      </View>
    </AppScreen>
  );
}
