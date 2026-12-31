import { Ionicons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { AppScreen } from "@/components/ui/app-screen";
import { Card, InputField, PrimaryButton } from "@/components/ui/wird-ui";
import { validateEmail } from "@/features/auth/validation";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import { login } from "@/services/supabase/auth";

export default function LoginScreen() {
  const { consumeIntendedRoute } = useAuth();
  const { language } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  const submit = async () => {
    setMessage("");
    if (!validateEmail(email) || !password) {
      setMessage(isAr ? "أدخل بريداً إلكترونياً صحيحاً وكلمة المرور." : "Enter a valid email and password.");
      return;
    }
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.error) { setMessage(result.error); return; }
    const target = consumeIntendedRoute() ?? "/(tabs)";
    router.replace(target as never);
  };

  return (
    <AppScreen>
      <View className="flex-1 justify-center gap-7 py-8">
        <View className="gap-3">
          <Text style={{ color: colors.accent }} className="text-xs font-bold uppercase tracking-[2.5px]">WIRD / وِرد</Text>
          <Text className="text-[32px] font-bold leading-[40px] tracking-[-0.6px] text-foreground">{isAr ? "سعيدون بعودتك." : "Good to have you back."}</Text>
          <Text className="text-base leading-7 text-muted">{isAr ? "عد إلى مساحتك الهادئة وواصل وِردك." : "Return to your quiet space and pick up where you left off."}</Text>
        </View>

        <Card variant="default" className="gap-4">
          <InputField label={isAr ? "البريد الإلكتروني" : "Email"} value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
          <View className="gap-2">
            <InputField label={isAr ? "كلمة المرور" : "Password"} value={password} onChangeText={setPassword} placeholder={isAr ? "كلمة المرور" : "Your password"} secureTextEntry={!showPassword} />
            <Pressable accessibilityRole="button" onPress={() => setShowPassword((value) => !value)} className="flex-row items-center gap-2 self-end py-1">
              <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={16} color={colors.primary} />
              <Text className="text-sm font-bold text-primary">{showPassword ? (isAr ? "إخفاء كلمة المرور" : "Hide password") : (isAr ? "إظهار كلمة المرور" : "Show password")}</Text>
            </Pressable>
          </View>
          <Link href="/(auth)/forgot" className="self-end text-sm font-bold text-primary">{isAr ? "نسيت كلمة المرور؟" : "Forgot password?"}</Link>
          {message ? <Text className="rounded-2xl bg-error/10 p-3.5 text-sm leading-5 text-error">{message}</Text> : null}
          <PrimaryButton title={loading ? (isAr ? "جارٍ تسجيل الدخول…" : "Logging in…") : (isAr ? "تسجيل الدخول" : "Log in")} loading={loading} disabled={googleBusy} onPress={() => void submit()} />
          <GoogleSignInButton disabled={loading} onBusyChange={setGoogleBusy} />
        </Card>

        <Link href="/(auth)/register" className="text-center text-sm font-bold text-primary">
          {isAr ? "جديد في وِرد؟ أنشئ حسابك" : "New to WIRD? Create an account"}
        </Link>
      </View>
    </AppScreen>
  );
}
