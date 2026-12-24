import { Redirect } from "expo-router";
import { ActivityIndicator, Image, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";

const logoIcon = require("@/assets/images/wird-logo-mark.png");

export default function EntryRoute() {
  const { status } = useAuth();
  const { language } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();

  if (status === "loading") {
    return (
      <AppScreen scroll={false}>
        <View className="flex-1 items-center justify-center gap-5">
          <Image
            source={logoIcon}
            className="h-24 w-24"
            resizeMode="contain"
            accessibilityLabel="WIRD"
          />
          <ActivityIndicator color={colors.primary} />
          <Text className="text-sm text-muted">
            {isAr ? "جارٍ استعادة جلستك…" : "Restoring your session…"}
          </Text>
        </View>
      </AppScreen>
    );
  }
  if (status === "authenticated") return <Redirect href="/(tabs)" />;
  if (status === "verification_pending") return <Redirect href="/(auth)/verify" />;
  return <Redirect href="/(auth)/welcome" />;
}
