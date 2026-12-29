import type { AuthResult } from "@/services/supabase/auth";
import { getSupabaseClient } from "@/services/supabase/client";
import { safeError, unavailable } from "@/services/supabase/errors";
import type {
  ActivityItem,
  ActivityMetadata,
  AppNotification,
  NotificationData,
  NotificationKind,
  NotificationPreferences,
} from "@/types/domain";

export async function listNotifications(userId: string): Promise<AuthResult<AppNotification[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase
    .from("notifications")
    .select("id, user_id, kind, title, body, group_id, data, is_read, created_at")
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
      data: (row.data as NotificationData | null) ?? {},
      isRead: row.is_read,
      createdAt: row.created_at,
    })),
    error: null,
  };
}

export async function getUnreadNotificationCount(userId: string): Promise<AuthResult<number>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("is_read", false);
  if (error) return { data: null, error: safeError(error, "Could not count unread notifications.") };
  return { data: count ?? 0, error: null };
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

export async function markAllNotificationsRead(): Promise<AuthResult<number>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc("mark_all_notifications_read");
  if (error) return { data: null, error: safeError(error, "Could not mark notifications read.") };
  return { data: Number(data ?? 0), error: null };
}

export async function listActivityEvents(limit = 50): Promise<AuthResult<ActivityItem[]>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase.rpc("list_my_activity_feed", { p_limit: limit });
  if (error) {
    return { data: null, error: safeError(error, "Could not load activity feed.") };
  }
  const rows = (data ?? []) as {
    id: string;
    user_id: string;
    username: string;
    display_name: string;
    avatar_url: string | null;
    group_id: string | null;
    group_name: string | null;
    action: string;
    summary: string;
    metadata?: ActivityMetadata | null;
    created_at: string;
  }[];
  return {
    data: rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      username: row.username,
      displayName: row.display_name,
      avatarUrl: row.avatar_url,
      groupId: row.group_id,
      groupName: row.group_name,
      action: row.action,
      summary: row.summary,
      metadata: row.metadata ?? {},
      createdAt: row.created_at,
    })),
    error: null,
  };
}

export async function getNotificationPreferences(
  userId: string,
): Promise<AuthResult<NotificationPreferences | null>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { data, error } = await supabase
    .from("notification_preferences")
    .select("reminder_enabled, reminder_hour, reminder_minute, quiet_encouragement, updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return { data: null, error: safeError(error, "Could not load reminder preferences.") };
  if (!data) return { data: null, error: null };
  return {
    data: {
      reminderEnabled: Boolean(data.reminder_enabled),
      reminderHour: Number(data.reminder_hour),
      reminderMinute: Number(data.reminder_minute),
      quietEncouragement: Boolean(data.quiet_encouragement),
      updatedAt: data.updated_at,
    },
    error: null,
  };
}

export async function upsertNotificationPreferences(
  userId: string,
  prefs: NotificationPreferences,
): Promise<AuthResult<NotificationPreferences>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const updatedAt = new Date().toISOString();
  const { data, error } = await supabase
    .from("notification_preferences")
    .upsert(
      {
        user_id: userId,
        reminder_enabled: prefs.reminderEnabled,
        reminder_hour: prefs.reminderHour,
        reminder_minute: prefs.reminderMinute,
        quiet_encouragement: prefs.quietEncouragement,
        updated_at: updatedAt,
      },
      { onConflict: "user_id" },
    )
    .select("reminder_enabled, reminder_hour, reminder_minute, quiet_encouragement, updated_at")
    .single();
  if (error) return { data: null, error: safeError(error, "Could not save reminder preferences.") };
  return {
    data: {
      reminderEnabled: Boolean(data.reminder_enabled),
      reminderHour: Number(data.reminder_hour),
      reminderMinute: Number(data.reminder_minute),
      quietEncouragement: Boolean(data.quiet_encouragement),
      updatedAt: data.updated_at,
    },
    error: null,
  };
}

export async function upsertPushToken(input: {
  userId: string;
  token: string;
  platform: "ios" | "android" | "web";
  timezone: string;
}): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.from("push_tokens").upsert(
    {
      user_id: input.userId,
      expo_push_token: input.token.trim(),
      platform: input.platform,
      timezone: input.timezone || "UTC",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "expo_push_token" },
  );
  if (error) return { data: null, error: safeError(error, "Could not register device notifications.") };
  return { data: true, error: null };
}

export async function deletePushToken(token: string): Promise<AuthResult<true>> {
  const supabase = getSupabaseClient();
  if (!supabase) return unavailable();
  const { error } = await supabase.from("push_tokens").delete().eq("expo_push_token", token.trim());
  if (error) return { data: null, error: safeError(error, "Could not remove device notification token.") };
  return { data: true, error: null };
}

export function subscribeToNotifications(userId: string, onChange: () => void): () => void {
  const supabase = getSupabaseClient();
  if (!supabase || !userId) return () => undefined;
  const channel = supabase
    .channel(`notifications:${userId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${userId}`,
      },
      () => onChange(),
    )
    .subscribe();
  return () => {
    void supabase.removeChannel(channel);
  };
}

export function subscribeToActivity(onChange: () => void): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) return () => undefined;
  const channel = supabase
    .channel("activity_events:feed")
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "activity_events",
      },
      () => onChange(),
    )
    .subscribe();
  return () => {
    void supabase.removeChannel(channel);
  };
}
