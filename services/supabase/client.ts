import "react-native-url-polyfill/auto";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { getSupabaseEnv } from "@/config/env";
import { createChunkedStorage, type StorageBackend } from "@/services/supabase/secure-storage";

function isWebSSR(): boolean {
  return Platform.OS === "web" && typeof window === "undefined";
}

function createAuthStorage(): StorageBackend | undefined {
  if (Platform.OS === "web") {
    // On web browsers, let Supabase Auth use globalThis.localStorage (the same backing
    // store as AsyncStorage on web, preserving existing sessions) with automatic
    // in-memory fallback when localStorage is unavailable or blocked.
    return undefined;
  }

  const secureBackend: StorageBackend = {
    getItem: (key) => SecureStore.getItemAsync(key),
    setItem: (key, value) => SecureStore.setItemAsync(key, value),
    removeItem: (key) => SecureStore.deleteItemAsync(key),
  };

  return createChunkedStorage(secureBackend, AsyncStorage);
}

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (isWebSSR()) {
    return null;
  }

  if (client) {
    return client;
  }

  const env = getSupabaseEnv();
  if (!env) {
    return null;
  }

  const storage = createAuthStorage();
  client = createClient(env.url, env.anonKey, {
    auth: {
      ...(storage ? { storage } : {}),
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });

  return client;
}

export const supabase = getSupabaseClient();
