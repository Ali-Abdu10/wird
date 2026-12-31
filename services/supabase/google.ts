import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";

import {
  AUTH_CALLBACK_URL,
  WEB_OAUTH_REDIRECT_URL,
  isOAuthCancellation,
  parseAuthCallbackParams,
} from "@/config/deep-links";
import { getSupabaseClient } from "@/services/supabase/client";
import { SUPABASE_UNAVAILABLE_MESSAGE, safeError } from "@/services/supabase/errors";

export type GoogleSignInResult =
  /** Web only: the browser is leaving for Google; app/auth/callback finishes the flow. */
  | { status: "redirecting" }
  | { status: "success" }
  | { status: "cancelled" }
  | { status: "error"; error: string };

const FALLBACK = "Google sign-in failed. Please try again.";

export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  const supabase = getSupabaseClient();
  if (!supabase) return { status: "error", error: SUPABASE_UNAVAILABLE_MESSAGE };

  try {
    const isWeb = Platform.OS === "web";
    const redirectTo = isWeb ? WEB_OAUTH_REDIRECT_URL : AUTH_CALLBACK_URL;
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        skipBrowserRedirect: !isWeb,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) return { status: "error", error: safeError(error, FALLBACK) };
    if (isWeb) return { status: "redirecting" };
    if (!data.url) return { status: "error", error: FALLBACK };

    const browser = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (browser.type !== "success") return { status: "cancelled" };

    const params = parseAuthCallbackParams({}, browser.url);
    if (isOAuthCancellation(params)) return { status: "cancelled" };

    if (params.code) {
      const result = await supabase.auth.exchangeCodeForSession(params.code);
      return result.error ? { status: "error", error: safeError(result.error, FALLBACK) } : { status: "success" };
    }
    if (params.accessToken && params.refreshToken) {
      const result = await supabase.auth.setSession({
        access_token: params.accessToken,
        refresh_token: params.refreshToken,
      });
      return result.error ? { status: "error", error: safeError(result.error, FALLBACK) } : { status: "success" };
    }
    return { status: "error", error: FALLBACK };
  } catch (error) {
    return { status: "error", error: safeError(error, FALLBACK) };
  }
}
