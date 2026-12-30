import { Link, type Href } from "expo-router";
import { Image, Pressable, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { IconButton } from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";

const logoIcon = require("@/assets/images/wird-logo-mark.png");

export default function WelcomeScreen() {
  const { language, setLanguage, isRTL, t } = useLocalization();
  const colors = useColors();
  const isAr = language === "ar";

  return (
    <AppScreen scroll={false}>
      <View style={{ flex: 1, paddingBottom: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
          <IconButton
            icon="language-outline"
            accessibilityLabel={t("common.changeLanguage")}
            onPress={() => setLanguage(isAr ? "en" : "ar")}
          />
        </View>

        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: 28 }}>
          <View
            style={{
              padding: 8,
              borderRadius: 42,
              borderWidth: 1,
              borderColor: `${colors.accent}40`,
              backgroundColor: `${colors.primary}0D`,
            }}
          >
            <View
              style={{
                width: 120,
                height: 120,
                borderRadius: 34,
                overflow: "hidden",
                backgroundColor: colors.primary,
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 14 },
                shadowOpacity: 0.22,
                shadowRadius: 28,
                elevation: 10,
              }}
            >
              <Image
                source={logoIcon}
                style={{ width: "100%", height: "100%" }}
                resizeMode="contain"
                accessibilityLabel={t("appName")}
              />
            </View>
          </View>

          <View style={{ alignItems: "center", gap: 12, paddingHorizontal: 8 }}>
            <Text
              style={{
                color: colors.primary,
                fontSize: 13,
                fontWeight: "700",
                letterSpacing: isRTL ? 0.5 : 3,
              }}
            >
              {t("welcome.brand")}
            </Text>
            <Text
              style={{
                color: colors.foreground,
                textAlign: "center",
                fontSize: 34,
                lineHeight: isAr ? 48 : 42,
                fontWeight: "700",
              }}
            >
              {t("welcome.headline")}
            </Text>
            <Text
              style={{
                color: colors.muted,
                textAlign: "center",
                fontSize: 16,
                lineHeight: 26,
                maxWidth: 320,
              }}
            >
              {t("welcome.subtitle")}
            </Text>
          </View>
        </View>

        <View style={{ gap: 12 }}>
          <Link href="/(auth)/register" asChild>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => ({
                minHeight: 54,
                borderRadius: 18,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.primary,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <Text style={{ color: colors.background, fontSize: 16, fontWeight: "700" }}>
                {t("welcome.createAccount")}
              </Text>
            </Pressable>
          </Link>
          <Link href="/(auth)/login" asChild>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => ({
                minHeight: 54,
                borderRadius: 18,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <Text style={{ color: colors.foreground, fontSize: 16, fontWeight: "700" }}>
                {t("welcome.login")}
              </Text>
            </Pressable>
          </Link>
          <Link href={"/(auth)/onboarding" as Href} asChild>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => ({
                minHeight: 44,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Text style={{ color: colors.primary, fontSize: 14, fontWeight: "700", textAlign: "center" }}>
                {t("welcome.howItWorks")}
              </Text>
            </Pressable>
          </Link>
        </View>
      </View>
    </AppScreen>
  );
}
