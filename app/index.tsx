import { Redirect } from "expo-router";
import { Image, View } from "react-native";

import { LoadingView, Screen } from "@/components/ui";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import { spacing } from "@/theme";

const logoIcon = require("@/assets/images/wird-logo-mark.png");

export default function EntryRoute() {
  const { status } = useAuth();
  const { language } = useLocalization();
  const isAr = language === "ar";

  if (status === "loading") {
    return (
      <Screen scroll={false}>
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            gap: spacing.xl,
          }}
        >
          <Image
            source={logoIcon}
            style={{ width: 92, height: 92 }}
            resizeMode="contain"
            accessibilityLabel="WIRD"
          />
          <View style={{ height: 64 }}>
            <LoadingView
              label={isAr ? "جارٍ استعادة جلستك…" : "Restoring your session…"}
            />
          </View>
        </View>
      </Screen>
    );
  }
  if (status === "authenticated") return <Redirect href="/(tabs)" />;
  if (status === "verification_pending") return <Redirect href="/(auth)/verify" />;
  return <Redirect href="/(auth)/welcome" />;
}
