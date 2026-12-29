import type { Session, User } from "@supabase/supabase-js";

import { AUTH_CALLBACK_URL, PASSWORD_RECOVERY_URL } from "@/config/deep-links";
import { getSupabaseClient } from "@/services/supabase/client";
import { safeError, unavailable, type ServiceResult } from "@/services/supabase/errors";
import type { UserProfile } from "@/types/domain";

export type AuthResult<T> = ServiceResult<T>;

export async function register(input: { email: string; password: string; displayName: string; username: string; timezone: string }): Promise<AuthResult<{ user: User | null; needsVerification: boolean }>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  try {
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      options: {
        emailRedirectTo: AUTH_CALLBACK_URL,
        data: { display_name: input.displayName.trim(), username: input.username.trim(), timezone: input.timezone },
      },
    });
    if (error) return { data: null, error: safeError(error) };
    return { data: { user: data.user, needsVerification: !data.session }, error: null };
  } catch (error) {
    return { data: null, error: safeError(error) };
  }
}

export async function login(email: string, password: string): Promise<AuthResult<{ session: Session; user: User }>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error || !data.session || !data.user) return { data: null, error: safeError(error ?? new Error("No session returned")) };
    return { data: { session: data.session, user: data.user }, error: null };
  } catch (error) {
    return { data: null, error: safeError(error) };
  }
}

export async function logout(): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.auth.signOut();
  return error ? { data: null, error: safeError(error) } : { data: true, error: null };
}

export async function resendVerification(email: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: email.trim().toLowerCase(),
    options: { emailRedirectTo: AUTH_CALLBACK_URL },
  });
  return error ? { data: null, error: safeError(error) } : { data: true, error: null };
}

export async function requestPasswordReset(email: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: PASSWORD_RECOVERY_URL });
  return error ? { data: null, error: safeError(error) } : { data: true, error: null };
}

export async function updatePassword(password: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.auth.updateUser({ password });
  return error ? { data: null, error: safeError(error) } : { data: true, error: null };
}

export async function getProfile(userId: string): Promise<AuthResult<UserProfile>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.from("profiles").select("id, username, display_name, avatar_url, timezone, created_at, updated_at").eq("id", userId).maybeSingle();
  if (error) return { data: null, error: safeError(error) };
  if (!data) return { data: null, error: "Your profile could not be found. Please contact support." };
  return { data: { id: data.id, username: data.username, displayName: data.display_name, avatarUrl: data.avatar_url, timezone: data.timezone, createdAt: data.created_at, updatedAt: data.updated_at }, error: null };
}

export async function updateProfile(userId: string, input: { displayName: string; username: string; timezone: string }): Promise<AuthResult<UserProfile>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.from("profiles").update({ display_name: input.displayName.trim(), username: input.username.trim(), timezone: input.timezone }).eq("id", userId).select("id, username, display_name, avatar_url, timezone, created_at, updated_at").single();
  if (error) return { data: null, error: safeError(error) };
  return { data: { id: data.id, username: data.username, displayName: data.display_name, avatarUrl: data.avatar_url, timezone: data.timezone, createdAt: data.created_at, updatedAt: data.updated_at }, error: null };
}
