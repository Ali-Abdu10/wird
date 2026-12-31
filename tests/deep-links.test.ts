import { describe, expect, it } from "vitest";

import {
  APP_SCHEME,
  AUTH_CALLBACK_URL,
  PASSWORD_RECOVERY_URL,
  WEB_OAUTH_REDIRECT_URL,
  isOAuthCancellation,
  parseAuthCallbackParams,
} from "../config/deep-links";

describe("deep-links config and callback parsing", () => {
  it("uses the consistent wird URL scheme", () => {
    expect(APP_SCHEME).toBe("wird");
    expect(AUTH_CALLBACK_URL).toBe("wird://auth/callback");
    expect(PASSWORD_RECOVERY_URL).toBe("wird://auth/callback?type=recovery");
  });

  it("parses recovery tokens from URL hash fragments", () => {
    const parsed = parseAuthCallbackParams(
      {},
      "wird://auth/callback#access_token=tok_a&refresh_token=tok_r&type=recovery",
    );
    expect(parsed.type).toBe("recovery");
    expect(parsed.accessToken).toBe("tok_a");
    expect(parsed.refreshToken).toBe("tok_r");
  });

  it("parses PKCE authorization code from query string", () => {
    const parsed = parseAuthCallbackParams({}, "wird://auth/callback?code=pkce_123&type=signup");
    expect(parsed.type).toBe("signup");
    expect(parsed.code).toBe("pkce_123");
  });

  it("prefers explicit route params over URL values", () => {
    const parsed = parseAuthCallbackParams(
      { type: "recovery", code: "route_code" },
      "wird://auth/callback?type=signup&code=url_code",
    );
    expect(parsed.type).toBe("recovery");
    expect(parsed.code).toBe("route_code");
  });

  it("extracts expired/invalid link errors cleanly", () => {
    const parsed = parseAuthCallbackParams(
      {},
      "wird://auth/callback?error=access_denied&error_description=Link+expired&type=recovery",
    );
    expect(parsed.error).toBe("access_denied");
    expect(parsed.errorDescription).toBe("Link expired");
    expect(parsed.type).toBe("recovery");
  });

  it("returns undefined fields for empty/arbitrary deep links", () => {
    const parsed = parseAuthCallbackParams({}, "wird://auth/callback");
    expect(parsed.code).toBeUndefined();
    expect(parsed.accessToken).toBeUndefined();
    expect(parsed.refreshToken).toBeUndefined();
  });
});

describe("Google OAuth redirects", () => {
  it("sends web sign-ins to the deployed app, never localhost", () => {
    expect(WEB_OAUTH_REDIRECT_URL).toBe("https://wird-web-preview.vercel.app/auth/callback");
  });

  it("tells a cancelled sign-in apart from an expired email link", () => {
    expect(isOAuthCancellation(parseAuthCallbackParams({}, "wird://auth/callback?error=access_denied"))).toBe(true);
    expect(
      isOAuthCancellation(
        parseAuthCallbackParams(
          {},
          "wird://auth/callback#error=access_denied&error_code=otp_expired&error_description=Email+link+has+expired",
        ),
      ),
    ).toBe(false);
  });
});
