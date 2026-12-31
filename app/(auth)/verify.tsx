import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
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
import { resendVerification } from "@/services/supabase/auth";
import { radii, spacing, typography } from "@/theme";

export default function VerifyScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const initialEmail =
    typeof params.email === "string" ? params.email.trim() : "";
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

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
            width: 64,
            height: 64,
            borderRadius: radii.card,
            backgroundColor: colors.surfaceSecondary,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="mail-open-outline" size={30} color={colors.primaryText} />
        </View>

        <View style={{ gap: spacing.md }}>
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
            {isAr ? "خطوة أخيرة" : "One more step"}
          </Text>
          <Text
            style={[
              typography.display,
              { color: colors.textPrimary, textAlign, writingDirection },
            ]}
          >
            {isAr ? "تحقق من بريدك." : "Check your inbox."}
          </Text>
          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, textAlign, writingDirection },
            ]}
          >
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
          <TextInputField
            label={isAr ? "البريد الإلكتروني" : "Email"}
            value={emailInput}
            onChangeText={setEmailInput}
            placeholder="name@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
          />
        ) : null}

        {message ? (
          <FeedbackBanner message={message} tone={isError ? "error" : "success"} />
        ) : null}

        <View style={{ gap: spacing.md }}>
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
    </Screen>
  );
}
