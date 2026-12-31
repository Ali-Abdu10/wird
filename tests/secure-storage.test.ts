import { describe, expect, it } from "vitest";

import {
  createChunkedStorage,
  sanitizeStorageKey,
  splitUtf8Chunks,
  type StorageBackend,
} from "../services/supabase/secure-storage";

function createMemoryBackend(): StorageBackend & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    async getItem(key) {
      return data.has(key) ? (data.get(key) ?? null) : null;
    },
    async setItem(key, value) {
      data.set(key, value);
    },
    async removeItem(key) {
      data.delete(key);
    },
  };
}

describe("secure-storage chunking and migration", () => {
  it("sanitizes keys injectively for SecureStore", () => {
    expect(sanitizeStorageKey("sb-project-auth-token")).toBe("sb-project-auth-token");
    const a = sanitizeStorageKey("sb:token/a");
    const b = sanitizeStorageKey("sb_token_a");
    expect(a).toMatch(/^[A-Za-z0-9._-]+$/);
    expect(b).toMatch(/^[A-Za-z0-9._-]+$/);
    expect(a).not.toBe(b);
  });

  it("splits multi-byte UTF-8 and emoji strings without breaking code points", () => {
    const input = "وِرد يومي ".repeat(30) + "🌙✨".repeat(20);
    const chunks = splitUtf8Chunks(input, 40);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(Buffer.byteLength(chunk, "utf8")).toBeLessThanOrEqual(40);
    }
    expect(chunks.join("")).toBe(input);
  });

  it("round-trips large values and cleans up stale trailing chunks on shrink", async () => {
    const backing = createMemoryBackend();
    const storage = createChunkedStorage(backing, undefined, 20);

    const large = JSON.stringify({ token: "x".repeat(120), name: "عبد الله" });
    await storage.setItem("sb-ref-auth-token", large);
    expect(await storage.getItem("sb-ref-auth-token")).toBe(large);
    expect(Number(backing.data.get("sb-ref-auth-token.chunks"))).toBeGreaterThan(3);

    const small = '{"ok":true}';
    await storage.setItem("sb-ref-auth-token", small);
    expect(await storage.getItem("sb-ref-auth-token")).toBe(small);
    expect(backing.data.get("sb-ref-auth-token.chunks")).toBe("1");
    expect(backing.data.has("sb-ref-auth-token.chunk.1")).toBe(false);

    await storage.removeItem("sb-ref-auth-token");
    expect(await storage.getItem("sb-ref-auth-token")).toBeNull();
    expect(backing.data.size).toBe(0);
  });

  it("returns null if any chunk is missing instead of returning corrupted data", async () => {
    const backing = createMemoryBackend();
    const storage = createChunkedStorage(backing, undefined, 10);

    await storage.setItem("session", "abcdefghijklmno");
    backing.data.delete("session.chunk.1");
    expect(await storage.getItem("session")).toBeNull();
  });

  it("migrates legacy AsyncStorage entries into secure backing and removes plaintext copy", async () => {
    const backing = createMemoryBackend();
    const legacy = createMemoryBackend();
    await legacy.setItem("sb-ref-auth-token", '{"access_token":"legacy-token"}');

    const storage = createChunkedStorage(backing, legacy, 16);
    const loaded = await storage.getItem("sb-ref-auth-token");

    expect(loaded).toBe('{"access_token":"legacy-token"}');
    expect(legacy.data.has("sb-ref-auth-token")).toBe(false);
    expect(backing.data.get("sb-ref-auth-token.chunks")).toBe("2");
  });
});
