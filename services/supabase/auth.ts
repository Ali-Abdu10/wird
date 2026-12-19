import type { Session, User } from "@supabase/supabase-js";

import { getSupabaseClient } from "@/services/supabase/client";
import { PASSWORD_RECOVERY_URL } from "@/config/deep-links";
import type { UserProfile } from "@/types/domain";

export type AuthResult<T> = { data: T; error: null } | { data: null; error: string };

function unavailable<T>(): AuthResult<T> {
  return { data: null, error: "Supabase is not configured. Add the authorized development environment first." };
}

function safeMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "Something went wrong. Please try again.";
  if (/invalid login credentials/i.test(message)) return "The email or password is incorrect.";
  if (/email not confirmed/i.test(message)) return "Please verify your email before logging in.";
  if (/user already registered/i.test(message)) return "This email is already registered. Try logging in instead.";
  if (/username/i.test(message) && /duplicate|unique|already/i.test(message)) return "That username is already taken.";
  if (/network|fetch|connection/i.test(message)) return "We could not reach Supabase. Check your connection and try again.";
  return "We could not complete that request. Please check your details and try again.";
}

export async function register(input: { email: string; password: string; displayName: string; username: string; timezone: string }): Promise<AuthResult<{ user: User | null; needsVerification: boolean }>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  try {
    const { data, error } = await supabase.auth.signUp({ email: input.email.trim().toLowerCase(), password: input.password, options: { data: { display_name: input.displayName.trim(), username: input.username.trim(), timezone: input.timezone } } });
    if (error) return { data: null, error: safeMessage(error) };
    return { data: { user: data.user, needsVerification: !data.session }, error: null };
  } catch (error) {
    return { data: null, error: safeMessage(error) };
  }
}

export async function login(email: string, password: string): Promise<AuthResult<{ session: Session; user: User }>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error || !data.session || !data.user) return { data: null, error: safeMessage(error ?? new Error("No session returned")) };
    return { data: { session: data.session, user: data.user }, error: null };
  } catch (error) {
    return { data: null, error: safeMessage(error) };
  }
}

export async function logout(): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.auth.signOut();
  return error ? { data: null, error: safeMessage(error) } : { data: true, error: null };
}

export async function resendVerification(email: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.auth.resend({ type: "signup", email: email.trim().toLowerCase() });
  return error ? { data: null, error: safeMessage(error) } : { data: true, error: null };
}

export async function requestPasswordReset(email: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: PASSWORD_RECOVERY_URL });
  return error ? { data: null, error: safeMessage(error) } : { data: true, error: null };
}

export async function updatePassword(password: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.auth.updateUser({ password });
  return error ? { data: null, error: safeMessage(error) } : { data: true, error: null };
}

export async function getProfile(userId: string): Promise<AuthResult<UserProfile>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.from("profiles").select("id, username, display_name, avatar_url, timezone, created_at, updated_at").eq("id", userId).maybeSingle();
  if (error) return { data: null, error: safeMessage(error) };
  if (!data) return { data: null, error: "Your profile could not be found. Please contact support." };
  return { data: { id: data.id, username: data.username, displayName: data.display_name, avatarUrl: data.avatar_url, timezone: data.timezone, createdAt: data.created_at, updatedAt: data.updated_at }, error: null };
}

export async function updateProfile(userId: string, input: { displayName: string; username: string; timezone: string }): Promise<AuthResult<UserProfile>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.from("profiles").update({ display_name: input.displayName.trim(), username: input.username.trim(), timezone: input.timezone }).eq("id", userId).select("id, username, display_name, avatar_url, timezone, created_at, updated_at").single();
  if (error) return { data: null, error: safeMessage(error) };
  return { data: { id: data.id, username: data.username, displayName: data.display_name, avatarUrl: data.avatar_url, timezone: data.timezone, createdAt: data.created_at, updatedAt: data.updated_at }, error: null };
}
