import * as Linking from "expo-linking";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { PrimaryButton, SecondaryButton } from "@/components/ui/wird-ui";
import { parseAuthCallbackParams } from "@/config/deep-links";
import { useColors } from "@/hooks/use-colors";
import { getSupabaseClient } from "@/services/supabase/client";

type CallbackState = "loading" | "error";

export default function AuthCallbackScreen() {
  const params = useLocalSearchParams<{
    type?: string;
    code?: string;
    access_token?: string;
    refresh_token?: string;
    error?: string;
    error_description?: string;
  }>();
  const colors = useColors();
  const [state, setState] = useState<CallbackState>("loading");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [errorType, setErrorType] = useState<"recovery" | "verification" | "generic">("generic");

  const {
    type: paramType,
    code: paramCode,
    access_token: paramAccessToken,
    refresh_token: paramRefreshToken,
    error: paramError,
    error_description: paramErrorDescription,
  } = params;

  useEffect(() => {
    let active = true;

    const fail = (message: string, kind: "recovery" | "verification" | "generic") => {
      if (!active) return;
      setErrorType(kind);
      setErrorMessage(message);
      setState("error");
    };

    const complete = async () => {
      const initialUrl = await Linking.getInitialURL();
      const parsed = parseAuthCallbackParams(
        {
          type: paramType,
          code: paramCode,
          access_token: paramAccessToken,
          refresh_token: paramRefreshToken,
          error: paramError,
          error_description: paramErrorDescription,
        },
        initialUrl,
      );
      const isRecovery = parsed.type === "recovery";
      const isVerification =
        parsed.type === "signup" || parsed.type === "email" || parsed.type === "invite";
      const errorKind = isRecovery ? "recovery" : isVerification ? "verification" : "generic";

      if (parsed.error) {
        fail(
          parsed.errorDescription ||
            (isRecovery
              ? "This password reset link is invalid or has expired."
              : "This authentication link is invalid or has expired."),
          errorKind,
        );
        return;
      }

      const supabase = getSupabaseClient();
      if (!supabase) {
        fail("Authentication is not configured for this environment.", errorKind);
        return;
      }

      // Establish session via PKCE code exchange or implicit access/refresh token pair.
      // Only navigate to the reset screen AFTER a valid recovery session is established.
      if (parsed.code) {
        const { error } = await supabase.auth.exchangeCodeForSession(parsed.code);
        if (error) {
          fail(
            isRecovery
              ? "Your password reset link is invalid or has expired. Please request a new one."
              : "Your verification link is invalid or has expired. Please request a new email.",
            errorKind,
          );
          return;
        }
        if (active) {
          router.replace((isRecovery ? "/(auth)/reset" : "/(tabs)") as never);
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
              ? "Your password reset link is invalid or has expired. Please request a new one."
              : "Your verification link is invalid or has expired. Please request a new email.",
            errorKind,
          );
          return;
        }
        if (active) {
          router.replace((isRecovery ? "/(auth)/reset" : "/(tabs)") as never);
        }
        return;
      }

      fail(
        isRecovery
          ? "This password reset link is missing required verification tokens or has expired."
          : "This authentication link is missing required verification tokens or has expired.",
        errorKind,
      );
    };

    void complete();
    return () => {
      active = false;
    };
  }, [
    paramAccessToken,
    paramCode,
    paramError,
    paramErrorDescription,
    paramRefreshToken,
    paramType,
  ]);

  if (state === "error") {
    return (
      <AppScreen scroll={false}>
        <View className="flex-1 items-center justify-center gap-6 px-4">
          <View className="gap-2">
            <Text className="text-center text-sm font-bold uppercase tracking-[2px] text-error">
              Link expired or invalid
            </Text>
            <Text className="text-center text-2xl font-bold text-foreground">
              Could not complete sign-in
            </Text>
            <Text className="text-center text-base leading-6 text-muted">{errorMessage}</Text>
          </View>
          {errorType === "recovery" ? (
            <PrimaryButton
              title="Request new reset link"
              onPress={() => router.replace("/(auth)/forgot" as never)}
            />
          ) : errorType === "verification" ? (
            <PrimaryButton
              title="Resend verification email"
              onPress={() => router.replace("/(auth)/verify" as never)}
            />
          ) : null}
          <SecondaryButton
            title="Back to welcome"
            onPress={() => router.replace("/(auth)/welcome" as never)}
          />
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen scroll={false}>
      <View className="flex-1 items-center justify-center gap-4">
        <ActivityIndicator color={colors.primary} />
        <Text className="text-sm text-muted">Completing secure sign-in…</Text>
      </View>
    </AppScreen>
  );
}
