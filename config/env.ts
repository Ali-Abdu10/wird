const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? "";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

export const appEnv = {
  supabaseUrl,
  supabaseAnonKey,
  isSupabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
} as const;

export function getSupabaseEnv() {
  if (!appEnv.isSupabaseConfigured) return null;
  return { url: appEnv.supabaseUrl, anonKey: appEnv.supabaseAnonKey };
}

export function requireSupabaseEnv() {
  const env = getSupabaseEnv();
  if (!env) {
    throw new Error("Supabase is not configured. Add the authorized development URL and anon key.");
  }
  return env;
}
