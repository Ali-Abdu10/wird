export const APP_SCHEME = "wird";
export const AUTH_CALLBACK_PATH = "auth/callback";
export const AUTH_CALLBACK_URL = `${APP_SCHEME}://${AUTH_CALLBACK_PATH}`;
export const PASSWORD_RECOVERY_URL = `${AUTH_CALLBACK_URL}?type=recovery`;

/**
 * Deployed web app. Web OAuth always returns here (never localhost), so this URL
 * must be listed in Supabase Auth > URL Configuration > Redirect URLs.
 */
export const WEB_APP_URL = "https://wird-web-preview.vercel.app";
export const WEB_OAUTH_REDIRECT_URL = `${WEB_APP_URL}/${AUTH_CALLBACK_PATH}`;

export type AuthCallbackParams = {
  type?: string;
  code?: string;
  accessToken?: string;
  refreshToken?: string;
  error?: string;
  errorCode?: string;
  errorDescription?: string;
};

/**
 * Safely parses Supabase auth callback parameters from route search params
 * and/or a full deep-link URL (query string and hash fragment).
 */
export function parseAuthCallbackParams(
  searchParams: {
    type?: string;
    code?: string;
    access_token?: string;
    refresh_token?: string;
    error?: string;
    error_code?: string;
    error_description?: string;
  },
  rawUrl?: string | null,
): AuthCallbackParams {
  let queryParams = new URLSearchParams();
  let hashParams = new URLSearchParams();

  if (rawUrl) {
    const [withoutHash, hashPart = ""] = rawUrl.split("#");
    const queryIndex = withoutHash.indexOf("?");
    if (queryIndex >= 0) {
      queryParams = new URLSearchParams(withoutHash.slice(queryIndex + 1));
    }
    if (hashPart) {
      const cleanHash = hashPart.startsWith("?") ? hashPart.slice(1) : hashPart;
      hashParams = new URLSearchParams(cleanHash);
    }
  }

  const pick = (routeVal: string | undefined, key: string): string | undefined => {
    const value = routeVal ?? hashParams.get(key) ?? queryParams.get(key) ?? undefined;
    return value && value.length > 0 ? value : undefined;
  };

  return {
    type: pick(searchParams.type, "type"),
    code: pick(searchParams.code, "code"),
    accessToken: pick(searchParams.access_token, "access_token"),
    refreshToken: pick(searchParams.refresh_token, "refresh_token"),
    error: pick(searchParams.error, "error"),
    errorCode: pick(searchParams.error_code, "error_code"),
    errorDescription: pick(searchParams.error_description, "error_description"),
  };
}

/** True when the user backed out at the provider, as opposed to an expired email link. */
export function isOAuthCancellation(params: AuthCallbackParams): boolean {
  return (
    params.error === "access_denied" &&
    params.errorCode !== "otp_expired" &&
    !/expired|invalid/i.test(params.errorDescription ?? "")
  );
}
