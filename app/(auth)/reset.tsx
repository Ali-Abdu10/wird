import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import {
  FeedbackBanner,
  PasswordInput,
  PrimaryButton,
  Screen,
  SecondaryButton,
} from "@/components/ui";
import { validatePassword } from "@/features/auth/validation";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import { updatePassword } from "@/services/supabase/auth";
import { radii, spacing, typography } from "@/theme";

export default function ResetPasswordScreen() {
  const { session, status, logout } = useAuth();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  if (status !== "loading" && !session) {
    return (
      <Screen>
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            gap: spacing.xxl,
            paddingVertical: spacing.xxl,
          }}
        >
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: radii.control + 2,
              backgroundColor: colors.errorSoft,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="time-outline" size={26} color={colors.error} />
          </View>
          <View style={{ gap: spacing.sm }}>
            <Text
              style={[
                typography.eyebrow,
                {
                  color: colors.error,
                  textAlign,
                  writingDirection,
                  letterSpacing: isRTL ? 0 : 1.5,
                  textTransform: isRTL ? "none" : "uppercase",
                },
              ]}
            >
              {isAr ? "جلسة الاستعادة مفقودة" : "Recovery session missing"}
            </Text>
            <Text
              style={[
                typography.screenTitle,
                { color: colors.textPrimary, textAlign, writingDirection },
              ]}
            >
              {isAr ? "انتهت صلاحية رابط إعادة التعيين." : "Reset link expired."}
            </Text>
            <Text
              style={[
                typography.body,
                { color: colors.textSecondary, textAlign, writingDirection },
              ]}
            >
              {isAr
                ? "افتح رابط إعادة تعيين صالح من بريدك الإلكتروني لاختيار كلمة مرور جديدة."
                : "Open a valid password reset link from your email to choose a new password."}
            </Text>
          </View>
          <View style={{ gap: spacing.md }}>
            <PrimaryButton
              title={isAr ? "طلب رابط جديد" : "Request new reset link"}
              onPress={() => router.replace("/(auth)/forgot" as never)}
            />
            <SecondaryButton
              title={isAr ? "العودة لتسجيل الدخول" : "Back to login"}
              onPress={() => router.replace("/(auth)/login" as never)}
            />
          </View>
        </View>
      </Screen>
    );
  }

  const submit = async () => {
    if (!validatePassword(password)) {
      setIsError(true);
      setMessage(
        isAr
          ? "استخدم 8 أحرف على الأقل تتضمن حرفاً ورقماً."
          : "Use at least 8 characters with a letter and a number.",
      );
      return;
    }
    if (password !== confirmation) {
      setIsError(true);
      setMessage(
        isAr ? "كلمتا المرور غير متطابقتين." : "Passwords do not match.",
      );
      return;
    }
    setLoading(true);
    const result = await updatePassword(password);
    if (result.error) {
      setLoading(false);
      setIsError(true);
      setMessage(result.error);
      return;
    }
    // End the recovery session explicitly so the user signs in cleanly with their new password.
    await logout();
    setLoading(false);
    setIsError(false);
    setMessage(
      isAr
        ? "تم تحديث كلمة المرور. يمكنك الآن تسجيل الدخول بها."
        : "Password updated. You can log in with your new password.",
    );
    router.replace("/(auth)/login" as never);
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
          <Ionicons
            name="lock-closed-outline"
            size={26}
            color={colors.primaryText}
          />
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
            {isAr ? "كلمة مرور جديدة" : "New password"}
          </Text>
          <Text
            style={[
              typography.display,
              { color: colors.textPrimary, textAlign, writingDirection },
            ]}
          >
            {isAr ? "اختر بداية جديدة." : "Choose a fresh start."}
          </Text>
          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, textAlign, writingDirection },
            ]}
          >
            {isAr
              ? "استخدم كلمة مرور لم تستخدمها هنا من قبل."
              : "Use a password you haven't used here before."}
          </Text>
        </View>

        <View style={{ gap: spacing.lg }}>
          <PasswordInput
            label={isAr ? "كلمة المرور الجديدة" : "New password"}
            value={password}
            onChangeText={setPassword}
            placeholder={isAr ? "8 أحرف على الأقل" : "At least 8 characters"}
          />
          <PasswordInput
            label={isAr ? "تأكيد كلمة المرور" : "Confirm password"}
            value={confirmation}
            onChangeText={setConfirmation}
            placeholder={isAr ? "أعد كتابة كلمة المرور" : "Repeat your password"}
          />
        </View>

        {message ? (
          <FeedbackBanner message={message} tone={isError ? "error" : "success"} />
        ) : null}

        <PrimaryButton
          title={
            loading
              ? isAr
                ? "جارٍ التحديث…"
                : "Updating…"
              : isAr
                ? "تحديث كلمة المرور"
                : "Update password"
          }
          loading={loading}
          onPress={() => void submit()}
        />
      </View>
    </Screen>
  );
}
