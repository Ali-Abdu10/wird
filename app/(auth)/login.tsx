import { Link, router } from "expo-router";
import { useState } from "react";
import { Image, Text, View } from "react-native";

import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import {
  FeedbackBanner,
  PasswordInput,
  PrimaryButton,
  Screen,
  TextInputField,
} from "@/components/ui";
import { validateEmail } from "@/features/auth/validation";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import { login } from "@/services/supabase/auth";
import { spacing, typography } from "@/theme";

const logoIcon = require("@/assets/images/wird-logo-mark.png");

export default function LoginScreen() {
  const { consumeIntendedRoute } = useAuth();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  const submit = async () => {
    setMessage("");
    if (!validateEmail(email) || !password) {
      setMessage(
        isAr
          ? "أدخل بريداً إلكترونياً صحيحاً وكلمة المرور."
          : "Enter a valid email and password.",
      );
      return;
    }
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.error) {
      setMessage(result.error);
      return;
    }
    const target = consumeIntendedRoute() ?? "/(tabs)";
    router.replace(target as never);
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
        <View style={{ gap: spacing.lg }}>
          <Image
            source={logoIcon}
            style={{ width: 56, height: 56 }}
            resizeMode="contain"
            accessibilityLabel="WIRD"
          />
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
              {isAr ? "مرحباً بعودتك" : "Welcome back"}
            </Text>
            <Text
              style={[
                typography.display,
                { color: colors.textPrimary, textAlign, writingDirection },
              ]}
            >
              {isAr ? "عُد إلى وِردك." : "Return to your wird."}
            </Text>
            <Text
              style={[
                typography.body,
                { color: colors.textSecondary, textAlign, writingDirection },
              ]}
            >
              {isAr
                ? "مساحة هادئة للعادة التي تحب المحافظة عليها."
                : "A calm space for the habit you want to keep."}
            </Text>
          </View>
        </View>

        <View style={{ gap: spacing.lg }}>
          <TextInputField
            label={isAr ? "البريد الإلكتروني" : "Email"}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <PasswordInput
            label={isAr ? "كلمة المرور" : "Password"}
            value={password}
            onChangeText={setPassword}
            placeholder={isAr ? "كلمة المرور" : "Your password"}
          />

          <Link
            href="/(auth)/forgot"
            style={[
              typography.label,
              { color: colors.primaryText, alignSelf: "flex-end" },
            ]}
          >
            {isAr ? "نسيت كلمة المرور؟" : "Forgot password?"}
          </Link>
        </View>

        {message ? <FeedbackBanner message={message} tone="error" /> : null}

        <PrimaryButton
          title={
            loading
              ? isAr
                ? "جارٍ تسجيل الدخول…"
                : "Logging in…"
              : isAr
                ? "تسجيل الدخول"
                : "Log in"
          }
          loading={loading}
          disabled={googleBusy}
          onPress={() => void submit()}
        />

        <GoogleSignInButton disabled={loading} onBusyChange={setGoogleBusy} />

        <Link
          href="/(auth)/register"
          style={[
            typography.label,
            { color: colors.primaryText, textAlign: "center" },
          ]}
        >
          {isAr
            ? "جديد في وِرد؟ أنشئ حسابك"
            : "New to WIRD? Create an account"}
        </Link>
      </View>
    </Screen>
  );
}
