import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import {
  InputField,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/wird-ui";
import { validateEmail } from "@/features/auth/validation";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { requestPasswordReset } from "@/services/supabase/auth";

export default function ForgotPasswordScreen() {
  const { language } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();

  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!validateEmail(email)) {
      setMessage(
        isAr ? "أدخل بريداً إلكترونياً صحيحاً." : "Enter a valid email address.",
      );
      return;
    }
    setLoading(true);
    const result = await requestPasswordReset(email);
    setLoading(false);
    setMessage(
      result.error ??
        (isAr
          ? "إن وُجد حساب مطابق، فسيصلك رابط استعادة كلمة المرور."
          : "If an account matches, a recovery link will be sent."),
    );
  };

  return (
    <AppScreen>
      <View className="flex-1 justify-center gap-7 py-8">
        <View
          style={{ backgroundColor: `${colors.primary}14` }}
          className="h-16 w-16 items-center justify-center rounded-3xl"
        >
          <Ionicons name="key-outline" size={30} color={colors.primary} />
        </View>

        <View className="gap-2">
          <Text className="text-[11px] font-bold uppercase tracking-[2.5px] text-accent">
            {isAr ? "استعادة الحساب" : "Account recovery"}
          </Text>
          <Text className="text-[34px] font-bold leading-[42px] tracking-[-0.8px] text-foreground">
            {isAr ? "استعد طريقك بسهولة." : "Find your way back."}
          </Text>
          <Text className="text-base leading-6 text-muted">
            {isAr
              ? "أدخل بريدك الإلكتروني وسنرسل لك رابط استعادة آمناً."
              : "Enter your email and we'll send a secure recovery link."}
          </Text>
        </View>

        <InputField
          label={isAr ? "البريد الإلكتروني" : "Email"}
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          autoCapitalize="none"
          keyboardType="email-address"
        />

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
                  ? "إرسال رابط الاستعادة"
                  : "Send recovery link"
            }
            loading={loading}
            onPress={() => void submit()}
          />
          <SecondaryButton
            title={isAr ? "العودة لتسجيل الدخول" : "Back to login"}
            onPress={() => router.replace("/(auth)/login" as never)}
          />
        </View>

        <Text className="text-xs leading-5 text-muted">
          {isAr
            ? "حفاظاً على الخصوصية، تظهر نفس الرسالة سواء كان الحساب موجوداً أم لا."
            : "For privacy, the same message is shown whether or not an account exists."}
        </Text>
      </View>
    </AppScreen>
  );
}
