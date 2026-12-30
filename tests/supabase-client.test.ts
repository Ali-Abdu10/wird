import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const createClientMock = vi.fn();
const asyncStorageMock = {
  getItem: vi.fn(async () => null),
  setItem: vi.fn(async () => undefined),
  removeItem: vi.fn(async () => undefined),
};
const secureStoreMock = {
  getItemAsync: vi.fn(async () => null),
  setItemAsync: vi.fn(async () => undefined),
  deleteItemAsync: vi.fn(async () => undefined),
};

const platformMock = { OS: "web" as "web" | "ios" | "android" };
const getSupabaseEnvMock = vi.fn(() => ({
  url: "https://example.supabase.co",
  anonKey: "anon-key",
}));

vi.mock("react-native-url-polyfill/auto", () => ({}));
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: asyncStorageMock,
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: createClientMock,
}));
vi.mock("expo-secure-store", () => secureStoreMock);
vi.mock("react-native", () => ({
  Platform: platformMock,
}));
vi.mock("@/config/env", () => ({
  getSupabaseEnv: getSupabaseEnvMock,
}));
vi.mock("@/services/supabase/secure-storage", async () =>
  vi.importActual("../services/supabase/secure-storage"),
);

describe("supabase client initialization", () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    platformMock.OS = "web";
    getSupabaseEnvMock.mockReturnValue({
      url: "https://example.supabase.co",
      anonKey: "anon-key",
    });
    createClientMock.mockImplementation(() => ({ id: Symbol("client") }));
    // Default to Node/SSR where window is undefined.
    vi.stubGlobal("window", undefined);
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      vi.stubGlobal("window", undefined);
    } else {
      vi.stubGlobal("window", originalWindow);
    }
  });

  it("skips client creation and storage access during web SSR", async () => {
    const { getSupabaseClient, supabase } = await import("../services/supabase/client");

    expect(supabase).toBeNull();
    expect(getSupabaseClient()).toBeNull();
    expect(createClientMock).not.toHaveBeenCalled();
    expect(asyncStorageMock.getItem).not.toHaveBeenCalled();
  });

  it("creates a single client on web browsers using default browser storage", async () => {
    vi.stubGlobal("window", { localStorage: {} });
    const { getSupabaseClient, supabase } = await import("../services/supabase/client");

    expect(supabase).not.toBeNull();
    expect(getSupabaseClient()).toBe(supabase);
    expect(createClientMock).toHaveBeenCalledTimes(1);
    expect(createClientMock).toHaveBeenCalledWith("https://example.supabase.co", "anon-key", {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
    expect(asyncStorageMock.getItem).not.toHaveBeenCalled();
  });

  it("lazily initializes once if loaded during SSR and called later in a browser", async () => {
    const { getSupabaseClient, supabase } = await import("../services/supabase/client");

    expect(supabase).toBeNull();
    expect(createClientMock).not.toHaveBeenCalled();

    vi.stubGlobal("window", { localStorage: {} });
    const first = getSupabaseClient();
    const second = getSupabaseClient();

    expect(first).not.toBeNull();
    expect(second).toBe(first);
    expect(createClientMock).toHaveBeenCalledTimes(1);
  });

  it("uses chunked SecureStore with AsyncStorage fallback on native platforms", async () => {
    platformMock.OS = "ios";
    const { getSupabaseClient, supabase } = await import("../services/supabase/client");

    expect(supabase).not.toBeNull();
    expect(getSupabaseClient()).toBe(supabase);
    expect(createClientMock).toHaveBeenCalledTimes(1);

    const options = createClientMock.mock.calls[0]?.[2];
    expect(options?.auth?.autoRefreshToken).toBe(true);
    expect(options?.auth?.persistSession).toBe(true);
    expect(options?.auth?.detectSessionInUrl).toBe(false);
    expect(options?.auth?.storage).toBeDefined();

    await options.auth.storage.getItem("sb-ref-auth-token");
    expect(secureStoreMock.getItemAsync).toHaveBeenCalled();
    expect(asyncStorageMock.getItem).toHaveBeenCalledWith("sb-ref-auth-token");
  });

  it("returns null when Supabase env vars are missing", async () => {
    vi.stubGlobal("window", { localStorage: {} });
    getSupabaseEnvMock.mockReturnValue(null as never);
    const { getSupabaseClient, supabase } = await import("../services/supabase/client");

    expect(supabase).toBeNull();
    expect(getSupabaseClient()).toBeNull();
    expect(createClientMock).not.toHaveBeenCalled();
  });
});
