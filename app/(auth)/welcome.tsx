import { Link, type Href } from "expo-router";
import { Image, Text, View } from "react-native";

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
    <AppScreen>
      <View className="flex-1 justify-between gap-10 pt-4">
        <View className="items-end">
          <IconButton
            icon="language-outline"
            accessibilityLabel={isAr ? "تغيير اللغة" : "Change language"}
            onPress={() => setLanguage(isAr ? "en" : "ar")}
          />
        </View>

        <View className="items-center gap-7">
          <View
            style={{
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 14 },
              shadowOpacity: 0.22,
              shadowRadius: 28,
              elevation: 10,
            }}
            className="h-32 w-32 overflow-hidden rounded-[36px]"
          >
            <Image
              source={logoIcon}
              className="h-full w-full"
              resizeMode="contain"
              accessibilityLabel="WIRD Logo"
            />
          </View>

          <View className="items-center gap-3">
            <Text className="text-sm font-bold uppercase tracking-[3px] text-primary">
              وِرد | WIRD
            </Text>
            <Text className="text-center text-4xl font-bold leading-tight text-foreground">
              {isAr ? "رفيقك للثبات" : "A calmer way to stay consistent."}
            </Text>
            <Text className="max-w-xs text-center text-base leading-7 text-muted">
              {isAr
                ? "وردك اليومي، ورفقة تعينك على الثبات."
                : "Your daily wird, with friends who help you stay consistent."}
            </Text>
          </View>
        </View>

        <View className="gap-3 pb-3">
          <Link
            href="/(auth)/register"
            className="rounded-2xl bg-primary p-4 text-center text-[15px] font-bold text-background"
          >
            {isAr ? "إنشاء حساب" : "Create an account"}
          </Link>
          <Link
            href="/(auth)/login"
            className="rounded-2xl border border-border bg-surface p-4 text-center text-[15px] font-bold text-foreground"
          >
            {isAr ? "تسجيل الدخول" : "Log in"}
          </Link>
          <Link
            href={"/(auth)/onboarding" as Href}
            className="p-3 text-center text-sm font-bold text-primary"
          >
            {isAr ? "تعرّف على كيف يعمل وِرد" : "See how WIRD works"}
          </Link>
        </View>
      </View>
    </AppScreen>
  );
}
