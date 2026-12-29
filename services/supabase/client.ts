import "react-native-url-polyfill/auto";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { getSupabaseEnv } from "@/config/env";
import { createChunkedStorage, type StorageBackend } from "@/services/supabase/secure-storage";

function createAuthStorage(): StorageBackend {
  if (Platform.OS === "web") {
    return AsyncStorage;
  }

  const secureBackend: StorageBackend = {
    getItem: (key) => SecureStore.getItemAsync(key),
    setItem: (key, value) => SecureStore.setItemAsync(key, value),
    removeItem: (key) => SecureStore.deleteItemAsync(key),
  };

  return createChunkedStorage(secureBackend, AsyncStorage);
}

let client: SupabaseClient | null = null;
const env = getSupabaseEnv();

if (env) {
  client = createClient(env.url, env.anonKey, {
    auth: {
      storage: createAuthStorage(),
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
}

export function getSupabaseClient() {
  return client;
}

export const supabase = client;
