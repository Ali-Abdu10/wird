import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, View } from "react-native";

import { FeedbackBanner, SecondaryButton } from "@/components/ui";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import { signInWithGoogle } from "@/services/supabase/google";
import { spacing } from "@/theme";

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

  const title = busy
    ? isAr
      ? "جارٍ الاتصال بـ Google…"
      : "Connecting to Google…"
    : isAr
      ? "المتابعة باستخدام Google"
      : "Continue with Google";

  return (
    <View style={{ gap: spacing.md }}>
      <SecondaryButton
        title={title}
        icon="logo-google"
        loading={busy}
        disabled={disabled}
        onPress={() => void press()}
      />
      {shownMessage ? <FeedbackBanner message={shownMessage} tone="error" /> : null}
    </View>
  );
}
