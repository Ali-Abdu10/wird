import { Ionicons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";

import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import {
  FeedbackBanner,
  PasswordInput,
  PrimaryButton,
  Screen,
  TextInputField,
} from "@/components/ui";
import { getRegistrationErrors } from "@/features/auth/validation";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { register } from "@/services/supabase/auth";
import { spacing, typography } from "@/theme";

const logoIcon = require("@/assets/images/wird-logo-mark.png");

export default function RegisterScreen() {
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const promiseRequired = isAr
    ? "يرجى الموافقة على ميثاق المجتمع للمتابعة."
    : "Please accept the community promise to continue.";

  const submit = async () => {
    setMessage("");
    const errors = getRegistrationErrors({
      displayName,
      username,
      email,
      password,
      confirmation,
    });
    if (!accepted) {
      setMessage(promiseRequired);
      return;
    }
    const firstError = Object.values(errors)[0];
    if (firstError) {
      setMessage(firstError);
      return;
    }
    setLoading(true);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const result = await register({
      displayName,
      username,
      email,
      password,
      timezone,
    });
    setLoading(false);
    if (result.error) {
      setMessage(result.error);
      return;
    }
    if (result.data?.needsVerification) {
      router.replace({ pathname: "/(auth)/verify", params: { email } } as never);
      return;
    }
    router.replace("/(tabs)" as never);
  };

  return (
    <Screen keyboardAvoiding>
      <View style={{ gap: spacing.xxl, paddingVertical: spacing.lg }}>
        <View style={{ gap: spacing.lg }}>
          <Image
            source={logoIcon}
            style={{ width: 48, height: 48 }}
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
              {isAr ? "بداية هادئة" : "Start gently"}
            </Text>
            <Text
              style={[
                typography.display,
                { color: colors.textPrimary, textAlign, writingDirection },
              ]}
            >
              {isAr ? "افتح مساحة لوِردك." : "Make room for your wird."}
            </Text>
            <Text
              style={[
                typography.body,
                { color: colors.textSecondary, textAlign, writingDirection },
              ]}
            >
              {isAr
                ? "بياناتك محمية وتُدار بأمان عبر Supabase Auth."
                : "Your password is managed securely by Supabase Auth."}
            </Text>
          </View>
        </View>

        <View style={{ gap: spacing.lg }}>
          <TextInputField
            label={isAr ? "الاسم الظاهر" : "Display name"}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder={isAr ? "كيف يراك أصدقاؤك" : "How friends see you"}
          />
          <TextInputField
            label={isAr ? "اسم المستخدم" : "Username"}
            value={username}
            onChangeText={setUsername}
            placeholder="yourname"
            autoCapitalize="none"
          />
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
            placeholder={isAr ? "8 أحرف على الأقل" : "At least 8 characters"}
          />
          <PasswordInput
            label={isAr ? "تأكيد كلمة المرور" : "Confirm password"}
            value={confirmation}
            onChangeText={setConfirmation}
            placeholder={isAr ? "أعد كتابة كلمة المرور" : "Repeat your password"}
          />
        </View>

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: accepted }}
          onPress={() => setAccepted((value) => !value)}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "flex-start",
            gap: spacing.md,
            opacity: pressed ? 0.78 : 1,
          })}
        >
          <View
            style={{
              width: 24,
              height: 24,
              borderRadius: 8,
              marginTop: 2,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 1.5,
              borderColor: accepted ? colors.primary : colors.border,
              backgroundColor: accepted ? colors.primary : colors.surface,
            }}
          >
            {accepted ? (
              <Ionicons name="checkmark" size={16} color={colors.onPrimary} />
            ) : null}
          </View>
          <Text
            style={[
              typography.caption,
              {
                flex: 1,
                color: colors.textSecondary,
                textAlign,
                writingDirection,
              },
            ]}
          >
            {isAr
              ? "سأستخدم وِرد كمساحة خاصة ومشجّعة، لا مكاناً للمقارنة أو التنافس."
              : "I will use WIRD as a private, encouraging space—not a place for judgment or competition."}
          </Text>
        </Pressable>

        {message ? <FeedbackBanner message={message} tone="error" /> : null}

        <PrimaryButton
          title={
            loading
              ? isAr
                ? "جارٍ إنشاء الحساب…"
                : "Creating account…"
              : isAr
                ? "إنشاء حساب"
                : "Create account"
          }
          loading={loading}
          disabled={googleBusy}
          onPress={() => void submit()}
        />

        <GoogleSignInButton
          disabled={loading}
          onBusyChange={setGoogleBusy}
          blockedMessage={accepted ? null : promiseRequired}
        />

        <Link
          href="/(auth)/login"
          style={[
            typography.label,
            { color: colors.primaryText, textAlign: "center" },
          ]}
        >
          {isAr
            ? "لديك حساب بالفعل؟ سجّل دخولك"
            : "Already have an account? Log in"}
        </Link>
      </View>
    </Screen>
  );
}
