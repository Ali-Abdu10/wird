import { Link, type Href } from "expo-router";
import { Image, Pressable, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { Card, IconButton, PrimaryButton, SecondaryButton } from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";

const logoIcon = require("@/assets/images/wird-logo-mark.png");

export default function WelcomeScreen() {
  const { language, setLanguage } = useLocalization();
  const colors = useColors();
  const isAr = language === "ar";

  return (
    <AppScreen scroll={false}>
      <View className="flex-1 justify-between pb-4 pt-2">
        <View className="flex-row items-center justify-between">
          <Text style={{ color: colors.accent }} className="text-xs font-bold uppercase tracking-[3px]">WIRD / وِرد</Text>
          <IconButton icon="language-outline" accessibilityLabel={isAr ? "تغيير اللغة" : "Change language"} onPress={() => setLanguage(isAr ? "en" : "ar")} />
        </View>

        <View className="gap-7">
          <View style={{ backgroundColor: colors.primary }} className="h-[220px] items-center justify-center overflow-hidden rounded-[36px]">
            <View style={{ borderColor: "rgba(255,255,255,0.16)" }} className="absolute h-[270px] w-[270px] rounded-full border" />
            <View style={{ borderColor: "rgba(255,255,255,0.12)" }} className="absolute h-[190px] w-[190px] rounded-full border" />
            <Image source={logoIcon} className="h-28 w-28" resizeMode="contain" accessibilityLabel="WIRD Logo" />
          </View>
          <View className="gap-3">
            <Text style={{ color: colors.accent }} className="text-xs font-bold uppercase tracking-[2.5px]">{isAr ? "رفقة على طريق الثبات" : "A GENTLER KIND OF CONSISTENCY"}</Text>
            <Text className="text-[38px] font-bold leading-[46px] tracking-[-1px] text-foreground">
              {isAr ? "اجعل لوِردك مكاناً في يومك." : "Make a little room for what matters."}
            </Text>
            <Text className="max-w-[420px] text-base leading-7 text-muted">
              {isAr ? "وردك اليومي، ورفقة تشجّعك على الثبات دون ضغط أو مقارنة." : "Your daily wird, and a circle of friends who encourage you without pressure or comparison."}
            </Text>
          </View>
          <Card className="gap-3" variant="default">
            <View className="flex-row items-center gap-3">
              <View style={{ backgroundColor: colors.surfaceMuted }} className="h-11 w-11 items-center justify-center rounded-2xl"><Text style={{ color: colors.primary }} className="text-xl">۞</Text></View>
              <View className="flex-1 gap-0.5">
                <Text className="font-bold text-foreground">{isAr ? "خطوة صغيرة كل يوم" : "A small step, every day"}</Text>
                <Text className="text-sm text-muted">{isAr ? "ومعاً تصبح العادة أيسر." : "And together, the habit feels lighter."}</Text>
              </View>
            </View>
          </Card>
        </View>

        <View className="gap-3">
          <Link href="/(auth)/register" asChild><View><PrimaryButton title={isAr ? "ابدأ رحلتك" : "Get started"} /></View></Link>
          <Link href="/(auth)/login" asChild><View><SecondaryButton title={isAr ? "لدي حساب بالفعل" : "I already have an account"} /></View></Link>
          <Link href={"/(auth)/onboarding" as Href} asChild>
            <Pressable className="min-h-11 items-center justify-center"><Text className="text-sm font-bold text-primary">{isAr ? "اكتشف كيف يعمل وِرد" : "Discover how WIRD works"}</Text></Pressable>
          </Link>
        </View>
      </View>
    </AppScreen>
  );
}
