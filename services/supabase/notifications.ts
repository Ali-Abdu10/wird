import type { AuthResult } from "@/services/supabase/auth";
import { getSupabaseClient } from "@/services/supabase/client";
import { safeError, unavailable } from "@/services/supabase/errors";
import type { ActivityItem, AppNotification, NotificationKind } from "@/types/domain";

type NotificationRow = {
  id: string; user_id: string; kind: string; title: string; body: string;
  group_id: string | null; is_read: boolean; created_at: string;
  actor_name: string | null; group_name: string | null;
};

export async function hasUnreadNotifications(): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const { count, error } = await supabase.from("notifications")
    .select("id", { count: "exact", head: true }).eq("is_read", false);
  return !error && (count ?? 0) > 0;
}

export async function listNotifications(): Promise<AuthResult<AppNotification[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc("list_my_notifications");
  if (error) return { data: null, error: safeError(error, "Could not load notifications.") };
  return {
    data: ((data ?? []) as NotificationRow[]).map((row) => ({
      id: row.id, userId: row.user_id, kind: row.kind as NotificationKind,
      title: row.title, body: row.body, groupId: row.group_id,
      isRead: row.is_read, createdAt: row.created_at,
      actorName: row.actor_name, groupName: row.group_name,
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
