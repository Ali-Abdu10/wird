import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { InputField, PrimaryButton, SecondaryButton } from "@/components/ui/wird-ui";
import { validateEmail } from "@/features/auth/validation";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { resendVerification } from "@/services/supabase/auth";

export default function VerifyScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const initialEmail =
    typeof params.email === "string" ? params.email.trim() : "";
  const { language } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();

  const [emailInput, setEmailInput] = useState(initialEmail);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  const resolvedEmail = emailInput.trim();
  const hasValidEmail = validateEmail(resolvedEmail);

  const resend = async () => {
    if (!hasValidEmail || loading) {
      setIsError(true);
      setMessage(
        isAr
          ? "أدخل بريدًا إلكترونيًا صالحًا لإعادة إرسال رابط التحقق."
          : "Enter a valid email address to resend the verification link.",
      );
      return;
    }
    setLoading(true);
    setMessage("");
    setIsError(false);
    const result = await resendVerification(resolvedEmail);
    setLoading(false);
    if (result.error) {
      setIsError(true);
      setMessage(result.error);
      return;
    }
    setIsError(false);
    setMessage(
      isAr
        ? "تم إرسال رابط تحقق جديد إلى بريدك الإلكتروني."
        : "A new verification email has been requested.",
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
          <Text className="text-[11px] font-bold uppercase tracking-[2.5px] text-accent">
            {isAr ? "خطوة أخيرة" : "One more step"}
          </Text>
          <Text className="text-[34px] font-bold leading-[42px] tracking-[-0.8px] text-foreground">
            {isAr ? "تحقق من بريدك." : "Check your inbox."}
          </Text>
          <Text className="text-base leading-7 text-muted">
            {initialEmail
              ? isAr
                ? `أرسلنا رابط تحقق إلى ${initialEmail}. أكّد بريدك الإلكتروني قبل الدخول إلى مساحتك الخاصة في وِرد.`
                : `We sent a verification link to ${initialEmail}. Confirm your email before entering your private WIRD space.`
              : isAr
                ? "أدخل بريدك الإلكتروني المسجّل لإعادة إرسال رابط التحقق."
                : "Enter your registered email address to request a fresh verification link."}
          </Text>
        </View>

        {!initialEmail ? (
          <InputField
            label={isAr ? "البريد الإلكتروني" : "Email"}
            value={emailInput}
            onChangeText={setEmailInput}
            placeholder="name@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
          />
        ) : null}

        {message ? (
          <Text
            className={`rounded-2xl p-3.5 text-sm leading-5 ${
              isError ? "bg-error/10 text-error" : "bg-primary/10 text-primary"
            }`}
          >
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
            disabled={!hasValidEmail}
            onPress={() => void resend()}
          />
          <SecondaryButton
            title={isAr ? "العودة للترحيب" : "Back to welcome"}
            onPress={() => router.replace("/(auth)/welcome" as never)}
          />
        </View>
      </View>
    </AppScreen>
  );
}
