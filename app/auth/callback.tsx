import { Ionicons } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Image, Text, View } from "react-native";

import {
  LoadingView,
  PrimaryButton,
  Screen,
  SecondaryButton,
} from "@/components/ui";
import { isOAuthCancellation, parseAuthCallbackParams } from "@/config/deep-links";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import { getSupabaseClient } from "@/services/supabase/client";
import { radii, spacing, typography } from "@/theme";

const logoIcon = require("@/assets/images/wird-logo-mark.png");

type CallbackState = "loading" | "error";

export default function AuthCallbackScreen() {
  const params = useLocalSearchParams<{
    type?: string;
    code?: string;
    access_token?: string;
    refresh_token?: string;
    error?: string;
    error_code?: string;
    error_description?: string;
  }>();
  const incomingUrl = Linking.useURL();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const isArRef = useRef(isAr);
  useEffect(() => {
    isArRef.current = isAr;
  }, [isAr]);

  const colors = useColors();
  const [state, setState] = useState<CallbackState>("loading");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [errorType, setErrorType] = useState<
    "recovery" | "verification" | "cancelled" | "failed" | "generic"
  >("generic");
  const [sessionReady, setSessionReady] = useState(false);
  const { status, consumeIntendedRoute } = useAuth();
  const processedPayloadRef = useRef<string | null>(null);

  const {
    type: paramType,
    code: paramCode,
    access_token: paramAccessToken,
    refresh_token: paramRefreshToken,
    error: paramError,
    error_code: paramErrorCode,
    error_description: paramErrorDescription,
  } = params;

  // Enter the app only once the auth provider has loaded the profile; navigating
  // as soon as the session exists would be bounced back by the tab guard.
  useEffect(() => {
    if (!sessionReady) return;
    if (status === "authenticated") {
      router.replace((consumeIntendedRoute() ?? "/(tabs)") as never);
    } else if (status === "verification_pending") {
      router.replace("/(auth)/verify" as never);
    }
  }, [consumeIntendedRoute, sessionReady, status]);

  useEffect(() => {
    let active = true;

    const fail = (
      message: string,
      kind: "recovery" | "verification" | "cancelled" | "failed" | "generic",
    ) => {
      if (!active) return;
      setErrorType(kind);
      setErrorMessage(message);
      setState("error");
    };

    const complete = async () => {
      const ar = isArRef.current;
      const fromIncoming = incomingUrl ? parseAuthCallbackParams({}, incomingUrl) : null;
      const incomingHasAuthData = Boolean(
        fromIncoming?.code ||
          fromIncoming?.accessToken ||
          fromIncoming?.refreshToken ||
          fromIncoming?.error,
      );

      const rawUrl = incomingUrl ?? (await Linking.getInitialURL());
      const parsed = incomingHasAuthData && fromIncoming
        ? fromIncoming
        : parseAuthCallbackParams(
            {
              type: paramType,
              code: paramCode,
              access_token: paramAccessToken,
              refresh_token: paramRefreshToken,
              error: paramError,
              error_code: paramErrorCode,
              error_description: paramErrorDescription,
            },
            rawUrl,
          );

      // Avoid double-exchanging single-use PKCE codes on re-renders or identical URL events.
      const payloadKey = JSON.stringify({
        type: parsed.type ?? "",
        code: parsed.code ?? "",
        accessToken: parsed.accessToken ?? "",
        refreshToken: parsed.refreshToken ?? "",
        error: parsed.error ?? "",
        errorDescription: parsed.errorDescription ?? "",
      });
      if (processedPayloadRef.current === payloadKey) return;
      processedPayloadRef.current = payloadKey;

      if (active) {
        setState("loading");
        setErrorMessage("");
      }

      const isRecovery = parsed.type === "recovery";
      const isVerification =
        parsed.type === "signup" ||
        parsed.type === "email" ||
        parsed.type === "invite";
      const errorKind = isRecovery
        ? "recovery"
        : isVerification
          ? "verification"
          : "generic";

      if (!isRecovery && !isVerification && isOAuthCancellation(parsed)) {
        fail(ar ? "لم يتم تسجيل الدخول." : "You were not signed in.", "cancelled");
        return;
      }

      if (!isRecovery && !isVerification && parsed.error === "server_error") {
        fail(
          ar ? "تعذّر تسجيل الدخول. حاول مرة أخرى." : "Sign-in failed. Please try again.",
          "failed",
        );
        return;
      }

      if (parsed.error) {
        fail(
          parsed.errorDescription ||
            (isRecovery
              ? ar
                ? "رابط إعادة تعيين كلمة المرور غير صالح أو منتهي الصلاحية."
                : "This password reset link is invalid or has expired."
              : ar
                ? "رابط التحقق غير صالح أو منتهي الصلاحية."
                : "This authentication link is invalid or has expired."),
          errorKind,
        );
        return;
      }

      const supabase = getSupabaseClient();
      if (!supabase) {
        fail(
          ar
            ? "لم يتم إعداد المصادقة في هذه البيئة."
            : "Authentication is not configured for this environment.",
          errorKind,
        );
        return;
      }

      // Establish session via PKCE code exchange or implicit access/refresh token pair.
      // Only navigate to the reset screen AFTER a valid recovery session is established.
      if (parsed.code) {
        const { error } = await supabase.auth.exchangeCodeForSession(parsed.code);
        if (error) {
          fail(
            isRecovery
              ? ar
                ? "رابط إعادة تعيين كلمة المرور غير صالح أو منتهي الصلاحية. يرجى طلب رابط جديد."
                : "Your password reset link is invalid or has expired. Please request a new one."
              : ar
                ? "رابط التحقق غير صالح أو منتهي الصلاحية. يرجى طلب رسالة جديدة."
                : "Your verification link is invalid or has expired. Please request a new email.",
            errorKind,
          );
          return;
        }
        if (!isRecovery) {
          setSessionReady(true);
        } else if (active) {
          router.replace("/(auth)/reset" as never);
        }
        return;
      }

      if (parsed.accessToken && parsed.refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: parsed.accessToken,
          refresh_token: parsed.refreshToken,
        });
        if (error) {
          fail(
            isRecovery
              ? ar
                ? "رابط إعادة تعيين كلمة المرور غير صالح أو منتهي الصلاحية. يرجى طلب رابط جديد."
                : "Your password reset link is invalid or has expired. Please request a new one."
              : ar
                ? "رابط التحقق غير صالح أو منتهي الصلاحية. يرجى طلب رسالة جديدة."
                : "Your verification link is invalid or has expired. Please request a new email.",
            errorKind,
          );
          return;
        }
        if (!isRecovery) {
          setSessionReady(true);
        } else if (active) {
          router.replace("/(auth)/reset" as never);
        }
        return;
      }

      fail(
        isRecovery
          ? ar
            ? "رابط إعادة التعيين يفتقد رمز التحقق المطلوب أو انتهت صلاحيته."
            : "This password reset link is missing required verification tokens or has expired."
          : ar
            ? "رابط المصادقة يفتقد رمز التحقق المطلوب أو انتهت صلاحيته."
            : "This authentication link is missing required verification tokens or has expired.",
        errorKind,
      );
    };

    void complete();
    return () => {
      active = false;
    };
  }, [
    incomingUrl,
    paramAccessToken,
    paramCode,
    paramError,
    paramErrorCode,
    paramErrorDescription,
    paramRefreshToken,
    paramType,
  ]);

  const profileFailed = sessionReady && (status === "missing_profile" || status === "error");

  if (state === "error" || profileFailed) {
    return (
      <Screen scroll={false}>
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            gap: spacing.xxl,
          }}
        >
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: radii.card,
              backgroundColor: colors.errorSoft,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="alert-circle-outline" size={32} color={colors.error} />
          </View>
          <View style={{ gap: spacing.sm, maxWidth: 340 }}>
            <Text
              style={[
                typography.eyebrow,
                {
                  color: colors.error,
                  textAlign: "center",
                  letterSpacing: isRTL ? 0 : 1.5,
                  textTransform: isRTL ? "none" : "uppercase",
                },
              ]}
            >
              {profileFailed
                ? isAr
                  ? "تعذّر تحميل الملف الشخصي"
                  : "Profile unavailable"
                : errorType === "cancelled"
                  ? isAr
                    ? "أُلغي تسجيل الدخول"
                    : "Sign-in cancelled"
                  : errorType === "failed"
                    ? isAr
                      ? "خطأ في تسجيل الدخول"
                      : "Sign-in error"
                    : isAr
                      ? "رابط غير صالح أو منتهٍ"
                      : "Link expired or invalid"}
            </Text>
            <Text
              style={[
                typography.screenTitle,
                { color: colors.textPrimary, textAlign: "center" },
              ]}
            >
              {isAr
                ? "تعذّر إتمام تسجيل الدخول"
                : "Could not complete sign-in"}
            </Text>
            <Text
              style={[
                typography.body,
                { color: colors.textSecondary, textAlign: "center" },
              ]}
            >
              {profileFailed
                ? isAr
                  ? "سجّلت الدخول، لكن تعذّر تحميل ملفك الشخصي. حاول مرة أخرى."
                  : "You are signed in, but your profile could not be loaded. Please try again."
                : errorMessage}
            </Text>
          </View>
          <View style={{ width: "100%", gap: spacing.md }}>
            {errorType === "recovery" ? (
              <PrimaryButton
                title={isAr ? "طلب رابط جديد" : "Request new reset link"}
                onPress={() => router.replace("/(auth)/forgot" as never)}
              />
            ) : errorType === "verification" ? (
              <PrimaryButton
                title={
                  isAr ? "إعادة إرسال رابط التحقق" : "Resend verification email"
                }
                onPress={() => router.replace("/(auth)/verify" as never)}
              />
            ) : errorType === "cancelled" || errorType === "failed" ? (
              <PrimaryButton
                title={isAr ? "العودة لتسجيل الدخول" : "Back to log in"}
                onPress={() => router.replace("/(auth)/login" as never)}
              />
            ) : null}
            <SecondaryButton
              title={isAr ? "العودة للترحيب" : "Back to welcome"}
              onPress={() => router.replace("/(auth)/welcome" as never)}
            />
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll={false}>
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.xl,
        }}
      >
        <Image
          source={logoIcon}
          style={{ width: 80, height: 80 }}
          resizeMode="contain"
          accessibilityLabel="WIRD"
        />
        <View style={{ height: 64 }}>
          <LoadingView
            label={
              isAr ? "جارٍ إتمام تسجيل الدخول الآمن…" : "Completing secure sign-in…"
            }
          />
        </View>
      </View>
    </Screen>
  );
}
