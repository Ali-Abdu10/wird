import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, View } from "react-native";

import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import { signInWithGoogle } from "@/services/supabase/google";

export function GoogleSignInButton({
  disabled = false,
  blockedMessage = null,
  onBusyChange,
}: {
  disabled?: boolean;
  /** When set, pressing the button shows this message instead of signing in. */
  blockedMessage?: string | null;
  onBusyChange?: (busy: boolean) => void;
}) {
  const colors = useColors();
  const { language } = useLocalization();
  const { status, consumeIntendedRoute } = useAuth();
  const isAr = language === "ar";
  const [pending, setPending] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [message, setMessage] = useState("");
  const profileFailed = signedIn && (status === "missing_profile" || status === "error");
  const busy = pending && !profileFailed;
  const shownMessage = profileFailed
    ? isAr
      ? "تعذّر تحميل ملفك الشخصي. حاول مرة أخرى."
      : "Your profile could not be loaded. Please try again."
    : message;

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  // Returning from Google with the browser's Back button can restore this page
  // from the back/forward cache with the spinner still running.
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted) setPending(false);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  useEffect(() => {
    if (signedIn && status === "authenticated") {
      router.replace((consumeIntendedRoute() ?? "/(tabs)") as never);
    }
  }, [consumeIntendedRoute, signedIn, status]);

  const press = async () => {
    setMessage("");
    setSignedIn(false);
    if (blockedMessage) {
      setMessage(blockedMessage);
      return;
    }
    setPending(true);
    const result = await signInWithGoogle();
    if (result.status === "redirecting") return;
    if (result.status === "success") {
      setSignedIn(true);
      return;
    }
    setPending(false);
    if (result.status === "error") {
      setMessage(isAr ? "تعذّر تسجيل الدخول عبر Google. حاول مرة أخرى." : result.error);
    }
  };

  const isDisabled = disabled || busy;
  const title = busy
    ? isAr ? "جارٍ الاتصال بـ Google…" : "Connecting to Google…"
    : isAr ? "المتابعة باستخدام Google" : "Continue with Google";

  return (
    <View className="gap-3">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled, busy }}
        disabled={isDisabled}
        onPress={() => void press()}
        style={({ pressed }) => [
          {
            minHeight: 52,
            borderRadius: 18,
            paddingHorizontal: 18,
            flexDirection: "row",
            gap: 10,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            opacity: isDisabled ? 0.5 : pressed ? 0.78 : 1,
          },
        ]}
      >
        {busy ? (
          <ActivityIndicator size="small" color={colors.foreground} />
        ) : (
          <Ionicons name="logo-google" size={18} color={colors.foreground} />
        )}
        <Text className="text-[15px] font-bold text-foreground">{title}</Text>
      </Pressable>
      {shownMessage ? (
        <Text className="rounded-2xl bg-error/10 p-3.5 text-sm leading-5 text-error">{shownMessage}</Text>
      ) : null}
    </View>
  );
}
