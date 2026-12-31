import { beforeEach, describe, expect, it, vi } from "vitest";

import { signInWithGoogle } from "../services/supabase/google";

const platform = vi.hoisted(() => ({ OS: "web" }));
const auth = vi.hoisted(() => ({
  signInWithOAuth: vi.fn(),
  setSession: vi.fn(),
  exchangeCodeForSession: vi.fn(),
}));
const openAuthSessionAsync = vi.hoisted(() => vi.fn());

vi.mock("react-native", () => ({ Platform: platform }));
vi.mock("expo-web-browser", () => ({ openAuthSessionAsync }));
vi.mock("@/services/supabase/client", () => ({ getSupabaseClient: () => ({ auth }) }));
vi.mock("@/config/deep-links", async () => vi.importActual("../config/deep-links"));
vi.mock("@/services/supabase/errors", async () => vi.importActual("../services/supabase/errors"));

describe("signInWithGoogle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    platform.OS = "web";
    auth.signInWithOAuth.mockResolvedValue({ data: { url: "https://auth.example/authorize" }, error: null });
    auth.setSession.mockResolvedValue({ error: null });
  });

  it("redirects the web page back to the deployed callback", async () => {
    await expect(signInWithGoogle()).resolves.toEqual({ status: "redirecting" });
    expect(auth.signInWithOAuth.mock.calls[0]?.[0]).toMatchObject({
      provider: "google",
      options: { redirectTo: "https://wird-web-preview.vercel.app/auth/callback", skipBrowserRedirect: false },
    });
    expect(openAuthSessionAsync).not.toHaveBeenCalled();
  });

  it("completes the Android flow through the app scheme", async () => {
    platform.OS = "android";
    openAuthSessionAsync.mockResolvedValue({ type: "success", url: "wird://auth/callback#access_token=a&refresh_token=r" });
    await expect(signInWithGoogle()).resolves.toEqual({ status: "success" });
    expect(openAuthSessionAsync).toHaveBeenCalledWith("https://auth.example/authorize", "wird://auth/callback");
    expect(auth.setSession).toHaveBeenCalledWith({ access_token: "a", refresh_token: "r" });
  });

  it("treats a closed browser as a cancellation", async () => {
    platform.OS = "android";
    openAuthSessionAsync.mockResolvedValue({ type: "cancel" });
    await expect(signInWithGoogle()).resolves.toEqual({ status: "cancelled" });
    expect(auth.setSession).not.toHaveBeenCalled();
  });

  it("reports a provider error safely", async () => {
    auth.signInWithOAuth.mockResolvedValue({ data: { url: null }, error: new Error("Failed to fetch") });
    await expect(signInWithGoogle()).resolves.toEqual({
      status: "error",
      error: "We could not reach the server. Check your connection and try again.",
    });
  });
});
