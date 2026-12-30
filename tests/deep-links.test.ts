import { describe, expect, it, afterEach, vi } from "vitest";

import {
  APP_SCHEME,
  AUTH_CALLBACK_URL,
  PASSWORD_RECOVERY_URL,
  authRedirectUrl,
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

describe("authRedirectUrl", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses the app scheme on native, which has no web origin", () => {
    vi.stubGlobal("window", {});
    expect(authRedirectUrl()).toBe(AUTH_CALLBACK_URL);
    expect(authRedirectUrl("recovery")).toBe(PASSWORD_RECOVERY_URL);
  });

  it("returns to the current site on web", () => {
    vi.stubGlobal("window", { location: { origin: "https://wird.example" } });
    expect(authRedirectUrl()).toBe("https://wird.example/auth/callback");
    expect(authRedirectUrl("recovery")).toBe("https://wird.example/auth/callback?type=recovery");
  });
});
