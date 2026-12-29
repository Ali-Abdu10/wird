export type StorageBackend = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

// Keep each SecureStore entry comfortably under the 2048-byte platform limit.
export const DEFAULT_CHUNK_BYTE_LIMIT = 1800;

/**
 * Maps arbitrary storage keys into SecureStore-compatible keys ([A-Za-z0-9._-]).
 * Injectively encodes '_' and any disallowed character so distinct keys never collide.
 */
export function sanitizeStorageKey(key: string): string {
  if (/^[A-Za-z0-9.-]+$/.test(key)) return key;
  return key.replace(/[^A-Za-z0-9.-]/g, (char) => `_${char.codePointAt(0)?.toString(16) ?? "0"}_`);
}

function utf8ByteLength(char: string): number {
  const codePoint = char.codePointAt(0) ?? 0;
  if (codePoint <= 0x7f) return 1;
  if (codePoint <= 0x7ff) return 2;
  if (codePoint <= 0xffff) return 3;
  return 4;
}

/**
 * Splits a string into chunks that each fit within `maxBytes` UTF-8 bytes
 * without ever splitting a Unicode code point / surrogate pair.
 */
export function splitUtf8Chunks(value: string, maxBytes = DEFAULT_CHUNK_BYTE_LIMIT): string[] {
  if (maxBytes < 4) {
    throw new Error("maxBytes must be at least 4 to fit any UTF-8 code point.");
  }
  if (value.length === 0) return [""];

  const chunks: string[] = [];
  let current = "";
  let currentBytes = 0;

  for (const char of value) {
    const bytes = utf8ByteLength(char);
    if (current.length > 0 && currentBytes + bytes > maxBytes) {
      chunks.push(current);
      current = char;
      currentBytes = bytes;
    } else {
      current += char;
      currentBytes += bytes;
    }
  }

  if (current.length > 0) {
    chunks.push(current);
  }

  return chunks;
}

function parseChunkCount(raw: string | null): number {
  if (!raw || !/^\d+$/.test(raw)) return 0;
  const count = Number.parseInt(raw, 10);
  return Number.isSafeInteger(count) && count > 0 ? count : 0;
}

/**
 * Wraps a size-limited secure storage backend (such as expo-secure-store) so
 * large Supabase auth sessions persist safely across chunks, and optionally
 * migrates existing entries out of a legacy AsyncStorage backend.
 */
export function createChunkedStorage(
  backing: StorageBackend,
  legacyFallback?: StorageBackend,
  maxBytes = DEFAULT_CHUNK_BYTE_LIMIT,
): StorageBackend {
  const keys = (rawKey: string) => {
    const base = sanitizeStorageKey(rawKey);
    return {
      base,
      manifest: `${base}.chunks`,
      chunk: (index: number) => `${base}.chunk.${index}`,
    };
  };

  const setItem = async (rawKey: string, value: string): Promise<void> => {
    const k = keys(rawKey);
    const oldCount = parseChunkCount(await backing.getItem(k.manifest));
    const chunks = splitUtf8Chunks(value, maxBytes);

    // Write all new chunks before flipping the manifest so readers never observe half-written data.
    for (let i = 0; i < chunks.length; i += 1) {
      await backing.setItem(k.chunk(i), chunks[i]);
    }
    await backing.setItem(k.manifest, String(chunks.length));

    // Clean up stale trailing chunks and any unchunked entry.
    for (let i = chunks.length; i < oldCount; i += 1) {
      await backing.removeItem(k.chunk(i));
    }
    await backing.removeItem(k.base);

    if (legacyFallback) {
      await legacyFallback.removeItem(rawKey);
    }
  };

  const getItem = async (rawKey: string): Promise<string | null> => {
    const k = keys(rawKey);
    const count = parseChunkCount(await backing.getItem(k.manifest));

    if (count > 0) {
      const parts: string[] = [];
      for (let i = 0; i < count; i += 1) {
        const part = await backing.getItem(k.chunk(i));
        if (part === null) return null;
        parts.push(part);
      }
      return parts.join("");
    }

    const direct = await backing.getItem(k.base);
    if (direct !== null) return direct;

    if (legacyFallback) {
      const legacy = await legacyFallback.getItem(rawKey);
      if (legacy !== null) {
        try {
          await setItem(rawKey, legacy);
        } catch {
          // Return legacy session even if best-effort migration fails.
        }
        return legacy;
      }
    }

    return null;
  };

  const removeItem = async (rawKey: string): Promise<void> => {
    const k = keys(rawKey);
    const oldCount = parseChunkCount(await backing.getItem(k.manifest));

    for (let i = 0; i < oldCount; i += 1) {
      await backing.removeItem(k.chunk(i));
    }
    await backing.removeItem(k.manifest);
    await backing.removeItem(k.base);

    if (legacyFallback) {
      await legacyFallback.removeItem(rawKey);
    }
  };

  return { getItem, setItem, removeItem };
}
