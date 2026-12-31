import { Link, router, type Href } from "expo-router";
import { Image, Pressable, Text, View } from "react-native";

import { IconButton, PrimaryButton, Screen, SecondaryButton } from "@/components/ui";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { spacing, typography } from "@/theme";

const logoIcon = require("@/assets/images/wird-logo-mark.png");

export default function WelcomeScreen() {
  const { language, setLanguage, isRTL } = useLocalization();
  const colors = useColors();
  const isAr = language === "ar";

  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, paddingBottom: spacing.lg }}>
        <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
          <IconButton
            icon="language-outline"
            accessibilityLabel={isAr ? "تغيير اللغة" : "Change language"}
            onPress={() => setLanguage(isAr ? "en" : "ar")}
          />
        </View>

        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            gap: spacing.xxl,
          }}
        >
          <View
            style={{
              width: 112,
              height: 112,
              borderRadius: 28,
              overflow: "hidden",
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Image
              source={logoIcon}
              style={{ width: 88, height: 88 }}
              resizeMode="contain"
              accessibilityLabel="WIRD Logo"
            />
          </View>

          <View style={{ alignItems: "center", gap: spacing.md }}>
            <Text
              style={[
                typography.eyebrow,
                {
                  color: colors.primaryText,
                  letterSpacing: isRTL ? 1 : 2.5,
                },
              ]}
            >
              وِرد | WIRD
            </Text>
            <Text
              style={[
                typography.display,
                {
                  color: colors.textPrimary,
                  textAlign: "center",
                  maxWidth: 340,
                },
              ]}
            >
              {isAr ? "رفيقك للثبات" : "A calmer way to stay consistent."}
            </Text>
            <Text
              style={[
                typography.body,
                {
                  color: colors.textSecondary,
                  textAlign: "center",
                  maxWidth: 320,
                },
              ]}
            >
              {isAr
                ? "وردك اليومي، ورفقة تعينك على الثبات."
                : "Your daily wird, with friends who help you stay consistent."}
            </Text>
          </View>
        </View>

        <View style={{ gap: spacing.md }}>
          <PrimaryButton
            title={isAr ? "إنشاء حساب" : "Create an account"}
            onPress={() => router.push("/(auth)/register" as never)}
          />
          <SecondaryButton
            title={isAr ? "تسجيل الدخول" : "Log in"}
            onPress={() => router.push("/(auth)/login" as never)}
          />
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
              <Text
                style={[
                  typography.label,
                  { color: colors.primaryText, textAlign: "center" },
                ]}
              >
                {isAr ? "تعرّف على كيف يعمل وِرد" : "See how WIRD works"}
              </Text>
            </Pressable>
          </Link>
        </View>
      </View>
    </Screen>
  );
}
