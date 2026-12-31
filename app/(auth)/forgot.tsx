import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import {
  FeedbackBanner,
  PrimaryButton,
  Screen,
  SecondaryButton,
  TextInputField,
} from "@/components/ui";
import { validateEmail } from "@/features/auth/validation";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { requestPasswordReset } from "@/services/supabase/auth";
import { radii, spacing, typography } from "@/theme";

export default function ForgotPasswordScreen() {
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!validateEmail(email)) {
      setIsError(true);
      setMessage(
        isAr ? "أدخل بريداً إلكترونياً صحيحاً." : "Enter a valid email address.",
      );
      return;
    }
    setLoading(true);
    const result = await requestPasswordReset(email);
    setLoading(false);
    setIsError(Boolean(result.error));
    setMessage(
      result.error ??
        (isAr
          ? "إن وُجد حساب مطابق، فسيصلك رابط استعادة كلمة المرور."
          : "If an account matches, a recovery link will be sent."),
    );
  };

  return (
    <Screen keyboardAvoiding>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          gap: spacing.section,
          paddingVertical: spacing.xxl,
        }}
      >
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: radii.control + 2,
            backgroundColor: colors.surfaceSecondary,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="key-outline" size={26} color={colors.primaryText} />
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text
            style={[
              typography.eyebrow,
              {
                color: colors.primaryText,
                textAlign,
                writingDirection,
                letterSpacing: isRTL ? 0 : 1.5,
                textTransform: isRTL ? "none" : "uppercase",
              },
            ]}
          >
            {isAr ? "استعادة الحساب" : "Account recovery"}
          </Text>
          <Text
            style={[
              typography.display,
              { color: colors.textPrimary, textAlign, writingDirection },
            ]}
          >
            {isAr ? "استعد طريقك بسهولة." : "Find your way back."}
          </Text>
          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, textAlign, writingDirection },
            ]}
          >
            {isAr
              ? "أدخل بريدك الإلكتروني وسنرسل لك رابط استعادة آمناً."
              : "Enter your email and we'll send a secure recovery link."}
          </Text>
        </View>

        <TextInputField
          label={isAr ? "البريد الإلكتروني" : "Email"}
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          autoCapitalize="none"
          keyboardType="email-address"
        />

        {message ? (
          <FeedbackBanner message={message} tone={isError ? "error" : "info"} />
        ) : null}

        <View style={{ gap: spacing.md }}>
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

        <Text
          style={[
            typography.caption,
            { color: colors.textSecondary, textAlign, writingDirection },
          ]}
        >
          {isAr
            ? "حفاظاً على الخصوصية، تظهر نفس الرسالة سواء كان الحساب موجوداً أم لا."
            : "For privacy, the same message is shown whether or not an account exists."}
        </Text>
      </View>
    </Screen>
  );
}
