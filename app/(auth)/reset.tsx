import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import {
  InputField,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/wird-ui";
import { validatePassword } from "@/features/auth/validation";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import { updatePassword } from "@/services/supabase/auth";

export default function ResetPasswordScreen() {
  const { session, status, logout } = useAuth();
  const { language } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  if (status !== "loading" && !session) {
    return (
      <AppScreen>
        <View className="flex-1 justify-center gap-6 py-8">
          <View
            style={{ backgroundColor: `${colors.error}18` }}
            className="h-16 w-16 items-center justify-center rounded-3xl"
          >
            <Ionicons name="time-outline" size={30} color={colors.error} />
          </View>
          <View className="gap-2">
            <Text className="text-xs font-bold uppercase tracking-[2px] text-error">
              {isAr ? "جلسة الاستعادة مفقودة" : "Recovery session missing"}
            </Text>
            <Text className="text-[30px] font-bold leading-[38px] tracking-[-0.6px] text-foreground">
              {isAr ? "انتهت صلاحية رابط إعادة التعيين." : "Reset link expired."}
            </Text>
            <Text className="text-base leading-6 text-muted">
              {isAr
                ? "افتح رابط إعادة تعيين صالح من بريدك الإلكتروني لاختيار كلمة مرور جديدة."
                : "Open a valid password reset link from your email to choose a new password."}
            </Text>
          </View>
          <PrimaryButton
            title={isAr ? "طلب رابط جديد" : "Request new reset link"}
            onPress={() => router.replace("/(auth)/forgot" as never)}
          />
          <SecondaryButton
            title={isAr ? "العودة لتسجيل الدخول" : "Back to login"}
            onPress={() => router.replace("/(auth)/login" as never)}
          />
        </View>
      </AppScreen>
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
    <AppScreen>
      <View className="flex-1 justify-center gap-7 py-8">
        <View
          style={{ backgroundColor: `${colors.primary}14` }}
          className="h-16 w-16 items-center justify-center rounded-3xl"
        >
          <Ionicons
            name="lock-closed-outline"
            size={30}
            color={colors.primary}
          />
        </View>

        <View className="gap-2">
          <Text className="text-[11px] font-bold uppercase tracking-[2.5px] text-accent">
            {isAr ? "كلمة مرور جديدة" : "New password"}
          </Text>
          <Text className="text-[34px] font-bold leading-[42px] tracking-[-0.8px] text-foreground">
            {isAr ? "اختر بداية جديدة." : "Choose a fresh start."}
          </Text>
          <Text className="text-base leading-6 text-muted">
            {isAr
              ? "استخدم كلمة مرور لم تستخدمها هنا من قبل."
              : "Use a password you haven't used here before."}
          </Text>
        </View>

        <View className="gap-4">
          <InputField
            label={isAr ? "كلمة المرور الجديدة" : "New password"}
            value={password}
            onChangeText={setPassword}
            placeholder={isAr ? "8 أحرف على الأقل" : "At least 8 characters"}
            secureTextEntry={!showPassword}
            rightAccessory={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  showPassword
                    ? isAr
                      ? "إخفاء كلمة المرور"
                      : "Hide password"
                    : isAr
                      ? "إظهار كلمة المرور"
                      : "Show password"
                }
                onPress={() => setShowPassword((prev) => !prev)}
                className="p-2"
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={colors.muted}
                />
              </Pressable>
            }
          />
          <InputField
            label={isAr ? "تأكيد كلمة المرور" : "Confirm password"}
            value={confirmation}
            onChangeText={setConfirmation}
            placeholder={isAr ? "أعد كتابة كلمة المرور" : "Repeat your password"}
            secureTextEntry={!showConfirm}
            rightAccessory={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  showConfirm
                    ? isAr
                      ? "إخفاء تأكيد كلمة المرور"
                      : "Hide password confirmation"
                    : isAr
                      ? "إظهار تأكيد كلمة المرور"
                      : "Show password confirmation"
                }
                onPress={() => setShowConfirm((prev) => !prev)}
                className="p-2"
              >
                <Ionicons
                  name={showConfirm ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={colors.muted}
                />
              </Pressable>
            }
          />
        </View>

        {message ? (
          <Text
            className={`rounded-2xl p-3.5 text-sm leading-5 ${
              isError ? "bg-error/10 text-error" : "bg-primary/10 text-primary"
            }`}
          >
            {message}
          </Text>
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
    </AppScreen>
  );
}
