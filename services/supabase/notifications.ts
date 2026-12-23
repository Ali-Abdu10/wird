import type { AuthResult } from "@/services/supabase/auth";
import { getSupabaseClient } from "@/services/supabase/client";
import type { ActivityItem, AppNotification, NotificationKind } from "@/types/domain";

function unavailable<T>(): AuthResult<T> {
  return { data: null, error: "Supabase is not configured. Add the authorized development environment first." };
}

function safeError(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export async function listNotifications(userId: string): Promise<AuthResult<AppNotification[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase
    .from("notifications")
    .select("id, user_id, kind, title, body, group_id, is_read, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return { data: null, error: safeError(error, "Could not load notifications.") };
  return {
    data: (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      kind: row.kind as NotificationKind,
      title: row.title,
      body: row.body,
      groupId: row.group_id,
      isRead: row.is_read,
      createdAt: row.created_at,
    })),
    error: null,
  };
}

export async function markNotificationRead(notificationId: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId);
  if (error) return { data: null, error: safeError(error, "Could not update notification.") };
  return { data: true, error: null };
}

export async function listActivityEvents(limit = 50): Promise<AuthResult<ActivityItem[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase
    .from("activity_events")
    .select("id, user_id, group_id, action, summary, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return { data: null, error: safeError(error, "Could not load activity feed.") };
  return {
    data: (data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      groupId: row.group_id,
      action: row.action,
      summary: row.summary,
      createdAt: row.created_at,
    })),
    error: null,
  };
}
