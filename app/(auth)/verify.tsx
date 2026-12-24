import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { PrimaryButton, SecondaryButton } from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { resendVerification } from "@/services/supabase/auth";

export default function VerifyScreen() {
  const { email = "your email" } = useLocalSearchParams<{ email?: string }>();
  const { language } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const resend = async () => {
    setLoading(true);
    const result = await resendVerification(email);
    setLoading(false);
    setMessage(
      result.error ??
        (isAr
          ? "تم إرسال رابط تحقق جديد إلى بريدك الإلكتروني."
          : "A new verification email has been requested."),
    );
  };

  return (
    <AppScreen>
      <View className="flex-1 justify-center gap-7 py-8">
        <View
          style={{ backgroundColor: `${colors.primary}14` }}
          className="h-20 w-20 items-center justify-center rounded-3xl"
        >
          <Ionicons name="mail-open-outline" size={38} color={colors.primary} />
        </View>

        <View className="gap-3">
          <Text className="text-xs font-bold uppercase tracking-[2px] text-primary">
            {isAr ? "خطوة أخيرة" : "One more step"}
          </Text>
          <Text className="text-4xl font-bold leading-tight text-foreground">
            {isAr ? "تحقق من بريدك." : "Check your inbox."}
          </Text>
          <Text className="text-base leading-7 text-muted">
            {isAr
              ? `أرسلنا رابط تحقق إلى ${email}. أكّد بريدك الإلكتروني قبل الدخول إلى مساحتك الخاصة في وِرد.`
              : `We sent a verification link to ${email}. Confirm your email before entering your private WIRD space.`}
          </Text>
        </View>

        {message ? (
          <Text className="rounded-2xl bg-primary/10 p-3.5 text-sm leading-5 text-primary">
            {message}
          </Text>
        ) : null}

        <View className="gap-3">
          <PrimaryButton
            title={
              loading
                ? isAr
                  ? "جارٍ الإرسال…"
                  : "Sending…"
                : isAr
                  ? "إعادة إرسال رابط التحقق"
                  : "Resend verification email"
            }
            loading={loading}
            onPress={() => void resend()}
          />
          <SecondaryButton
            title={isAr ? "العودة للترحيب" : "Back to welcome"}
            onPress={() => router.replace("/(auth)/welcome" as never)}
          />
        </View>

        <Text className="text-xs leading-5 text-muted">
          {isAr
            ? "يتطلب إرسال البريد تفعيل مزوّد بريد إلكتروني في Supabase."
            : "Email delivery requires a configured Supabase email provider. This flow has not been live-tested in the current environment."}
        </Text>
      </View>
    </AppScreen>
  );
}
