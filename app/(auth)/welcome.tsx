import { Link, type Href } from "expo-router";
import { Image, Pressable, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { IconButton } from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";

const logoIcon = require("@/assets/images/wird-logo-mark.png");

export default function WelcomeScreen() {
  const { language, setLanguage } = useLocalization();
  const colors = useColors();
  const isAr = language === "ar";

  return (
    <AppScreen scroll={false}>
      <View style={{ flex: 1, paddingBottom: 16 }}>
        <View style={{ alignItems: "flex-end" }}>
          <IconButton
            icon="language-outline"
            accessibilityLabel={isAr ? "تغيير اللغة" : "Change language"}
            onPress={() => setLanguage(isAr ? "en" : "ar")}
          />
        </View>

        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: 24 }}>
          <View
            style={{
              width: 128,
              height: 128,
              borderRadius: 36,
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
              accessibilityLabel="WIRD Logo"
            />
          </View>

          <View style={{ alignItems: "center", gap: 12 }}>
            <Text style={{ color: colors.primary, fontSize: 14, fontWeight: "700", letterSpacing: 3 }}>
              وِرد | WIRD
            </Text>
            <Text style={{ color: colors.foreground, textAlign: "center", fontSize: 34, fontWeight: "700" }}>
              {isAr ? "رفيقك للثبات" : "A calmer way to stay consistent."}
            </Text>
            <Text style={{ color: colors.muted, textAlign: "center", fontSize: 16, lineHeight: 26, maxWidth: 320 }}>
              {isAr
                ? "وردك اليومي، ورفقة تعينك على الثبات."
                : "Your daily wird, with friends who help you stay consistent."}
            </Text>
          </View>
        </View>

        <View style={{ gap: 12 }}>
          <Link href="/(auth)/register" asChild>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => ({
                minHeight: 54, borderRadius: 18, alignItems: "center", justifyContent: "center",
                backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1,
              })}
            >
              <Text style={{ color: colors.background, fontSize: 16, fontWeight: "700" }}>
                {isAr ? "إنشاء حساب" : "Create an account"}
              </Text>
            </Pressable>
          </Link>
          <Link href="/(auth)/login" asChild>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => ({
                minHeight: 54, borderRadius: 18, alignItems: "center", justifyContent: "center",
                backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <Text style={{ color: colors.foreground, fontSize: 16, fontWeight: "700" }}>
                {isAr ? "تسجيل الدخول" : "Log in"}
              </Text>
            </Pressable>
          </Link>
          <Link href={"/(auth)/onboarding" as Href} asChild>
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => ({
                minHeight: 44, alignItems: "center", justifyContent: "center",
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Text style={{ color: colors.primary, fontSize: 14, fontWeight: "700", textAlign: "center" }}>
                {isAr ? "تعرّف على كيف يعمل وِرد" : "See how WIRD works"}
              </Text>
            </Pressable>
          </Link>
        </View>
      </View>
    </AppScreen>
  );
}
