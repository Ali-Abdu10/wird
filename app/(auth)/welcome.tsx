import { Ionicons } from "@expo/vector-icons";
import { Link, type Href } from "expo-router";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { IconButton } from "@/components/ui/wird-ui";
import { useLocalization } from "@/lib/localization-provider";

export default function WelcomeScreen() {
  const { language, setLanguage } = useLocalization();
  return (
    <AppScreen>
      <View className="flex-1 justify-between gap-10 pt-4">
        <View className="items-end"><IconButton icon="language-outline" accessibilityLabel="Change language" onPress={() => setLanguage(language === "en" ? "ar" : "en")} /></View>
        <View className="items-center gap-7">
          <View className="h-28 w-28 items-center justify-center rounded-[36px] bg-primary shadow-lg"><Ionicons name="book-outline" size={48} color="#F4F0E7" /></View>
          <View className="items-center gap-3"><Text className="text-sm font-bold uppercase tracking-[3px] text-primary">وِرد | WIRD</Text><Text className="text-center text-4xl font-bold leading-tight text-foreground">{language === "ar" ? "رفيقك للثبات" : "A calmer way to stay consistent."}</Text><Text className="max-w-xs text-center text-base leading-7 text-muted">{language === "ar" ? "وردك اليومي، ورفقة تعينك على الثبات." : "Your daily wird, with friends who help you stay consistent."}</Text></View>
        </View>
        <View className="gap-3 pb-3"><Link href="/(auth)/register" className="rounded-2xl bg-primary p-4 text-center font-bold text-background">{language === "ar" ? "إنشاء حساب" : "Create an account"}</Link><Link href="/(auth)/login" className="rounded-2xl border border-border bg-surface p-4 text-center font-bold text-foreground">{language === "ar" ? "تسجيل الدخول" : "Log in"}</Link><Link href={"/(auth)/onboarding" as Href} className="p-3 text-center text-sm font-bold text-primary">See how WIRD works</Link></View>
      </View>
    </AppScreen>
  );
}
