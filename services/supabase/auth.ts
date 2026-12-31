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

function resolveAvatarMimeAndExt(mimeType?: string | null, fileName?: string | null): { mime: string; ext: "jpg" | "png" | "webp" } {
  const normalizedMime = (mimeType ?? "").toLowerCase();
  if (normalizedMime === "image/png" || /\.png$/i.test(fileName ?? "")) {
    return { mime: "image/png", ext: "png" };
  }
  if (normalizedMime === "image/webp" || /\.webp$/i.test(fileName ?? "")) {
    return { mime: "image/webp", ext: "webp" };
  }
  return { mime: "image/jpeg", ext: "jpg" };
}

function decodeBase64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/^data:[^;]+;base64,/, "").replace(/\s/g, "");
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const output: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of clean) {
    if (ch === "=") break;
    const index = chars.indexOf(ch);
    if (index === -1) continue;
    buffer = (buffer << 6) | index;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      output.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(output);
}

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export async function uploadAvatar(
  userId: string,
  asset: { uri: string; mimeType?: string | null; fileName?: string | null; base64?: string | null },
): Promise<AuthResult<UserProfile>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  try {
    const { mime, ext } = resolveAvatarMimeAndExt(asset.mimeType, asset.fileName);
    const bytes = asset.base64
      ? decodeBase64ToBytes(asset.base64)
      : new Uint8Array(await (await fetch(asset.uri)).arrayBuffer());

    if (bytes.byteLength === 0) {
      return { data: null, error: "Could not read the selected image." };
    }
    if (bytes.byteLength > MAX_AVATAR_BYTES) {
      return { data: null, error: "Please choose an image smaller than 2 MB." };
    }

    const path = `${userId}/avatar.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, bytes, { contentType: mime, upsert: true });
    if (uploadError) {
      return { data: null, error: safeError(uploadError, "Could not upload profile photo.") };
    }

    const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(path);
    const avatarUrl = `${urlData.publicUrl}?v=${Date.now()}`;

    const { data, error } = await supabase.rpc("set_my_avatar_url", { p_avatar_url: avatarUrl });
    if (error || !data) {
      return { data: null, error: safeError(error, "Could not save profile photo.") };
    }
    return {
      data: {
        id: data.id,
        username: data.username,
        displayName: data.display_name,
        avatarUrl: data.avatar_url,
        timezone: data.timezone,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
      error: null,
    };
  } catch (error) {
    return { data: null, error: safeError(error, "Could not upload profile photo.") };
  }
}

export async function removeAvatar(userId: string): Promise<AuthResult<UserProfile>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  try {
    const { data: files } = await supabase.storage.from("avatars").list(userId);
    if (files && files.length > 0) {
      const paths = files.map((file) => `${userId}/${file.name}`);
      await supabase.storage.from("avatars").remove(paths);
    }
    const { data, error } = await supabase.rpc("set_my_avatar_url", { p_avatar_url: null });
    if (error || !data) {
      return { data: null, error: safeError(error, "Could not remove profile photo.") };
    }
    return {
      data: {
        id: data.id,
        username: data.username,
        displayName: data.display_name,
        avatarUrl: data.avatar_url,
        timezone: data.timezone,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
      error: null,
    };
  } catch (error) {
    return { data: null, error: safeError(error, "Could not remove profile photo.") };
  }
}

export async function deleteAccount(userId: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  try {
    // Best-effort storage cleanup inside the user's own avatar folder before account removal.
    const { data: files } = await supabase.storage.from("avatars").list(userId);
    if (files && files.length > 0) {
      await supabase.storage.from("avatars").remove(files.map((file) => `${userId}/${file.name}`));
    }
  } catch {
    // Ignore storage cleanup failure so account deletion is never blocked.
  }

  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    return { data: null, error: safeError(error, "Could not delete your account. Please try again.") };
  }
  await supabase.auth.signOut();
  return { data: true, error: null };
}
