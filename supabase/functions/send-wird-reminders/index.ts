// Supabase Edge Function: send-wird-reminders
// Invoked on a 15-minute schedule by pg_cron + pg_net using Authorization: Bearer <CRON_SECRET>.
// Inserts deduplicated daily `wird_reminder` notifications and dispatches Expo Push messages
// to users whose local reminder window matches now() and who still have an incomplete active wird.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
const WINDOW_MINUTES = 15;

type PrefRow = {
  user_id: string;
  reminder_enabled: boolean;
  reminder_hour: number;
  reminder_minute: number;
};

type ProfileRow = {
  id: string;
  timezone: string;
};

type TokenRow = {
  user_id: string;
  expo_push_token: string;
};

function localClock(now: Date, timeZone: string): { date: string; hour: number; minute: number } {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const parts = Object.fromEntries(formatter.formatToParts(now).map((p) => [p.type, p.value]));
    const hour = Number(parts.hour === "24" ? 0 : parts.hour);
    const minute = Number(parts.minute);
    return {
      date: `${parts.year}-${parts.month}-${parts.day}`,
      hour,
      minute,
    };
  } catch {
    return {
      date: now.toISOString().slice(0, 10),
      hour: now.getUTCHours(),
      minute: now.getUTCMinutes(),
    };
  }
}

function isWithinReminderWindow(
  currentHour: number,
  currentMinute: number,
  targetHour: number,
  targetMinute: number,
): boolean {
  const nowMinutes = currentHour * 60 + currentMinute;
  const targetMinutes = targetHour * 60 + targetMinute;
  const delta = nowMinutes - targetMinutes;
  return delta >= 0 && delta < WINDOW_MINUTES;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const cronSecret = Deno.env.get("CRON_SECRET");
  const authHeader = req.headers.get("Authorization") ?? "";
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "Missing Supabase env" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const now = new Date();
  const { data: prefs, error: prefsError } = await admin
    .from("notification_preferences")
    .select("user_id, reminder_enabled, reminder_hour, reminder_minute")
    .eq("reminder_enabled", true);

  if (prefsError || !prefs?.length) {
    return new Response(JSON.stringify({ checked: 0, sent: 0 }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  const userIds = (prefs as PrefRow[]).map((p) => p.user_id);
  const { data: profiles } = await admin
    .from("profiles")
    .select("id, timezone")
    .in("id", userIds);

  const timezoneByUser = new Map<string, string>();
  for (const p of (profiles ?? []) as ProfileRow[]) {
    timezoneByUser.set(p.id, p.timezone || "UTC");
  }

  const dueUsers: Array<{ userId: string; localDate: string }> = [];
  for (const pref of prefs as PrefRow[]) {
    const tz = timezoneByUser.get(pref.user_id) ?? "UTC";
    const clock = localClock(now, tz);
    if (isWithinReminderWindow(clock.hour, clock.minute, pref.reminder_hour, pref.reminder_minute)) {
      dueUsers.push({ userId: pref.user_id, localDate: clock.date });
    }
  }

  if (!dueUsers.length) {
    return new Response(JSON.stringify({ checked: prefs.length, sent: 0 }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  const dueIds = dueUsers.map((u) => u.userId);
  const { data: tokens } = await admin
    .from("push_tokens")
    .select("user_id, expo_push_token")
    .in("user_id", dueIds);

  const tokensByUser = new Map<string, string[]>();
  for (const row of (tokens ?? []) as TokenRow[]) {
    const list = tokensByUser.get(row.user_id) ?? [];
    list.push(row.expo_push_token);
    tokensByUser.set(row.user_id, list);
  }

  let notified = 0;
  const expoMessages: Array<Record<string, unknown>> = [];

  for (const { userId, localDate } of dueUsers) {
    // Check if we already sent today's reminder for this user.
    const { data: existingReminder } = await admin
      .from("notifications")
      .select("id")
      .eq("user_id", userId)
      .eq("kind", "wird_reminder")
      .contains("data", { wird_date: localDate })
      .limit(1);

    if (existingReminder && existingReminder.length > 0) continue;

    // Verify user belongs to at least one group with an active plan not completed today.
    const { data: memberships } = await admin
      .from("group_members")
      .select("group_id, groups!inner(id, name, timezone)")
      .eq("user_id", userId);

    if (!memberships?.length) continue;

    let pendingGroup: { id: string; name: string; today: string } | null = null;
    for (const m of memberships as Array<{
      group_id: string;
      groups: { id: string; name: string; timezone: string } | { id: string; name: string; timezone: string }[];
    }>) {
      const grp = Array.isArray(m.groups) ? m.groups[0] : m.groups;
      if (!grp) continue;
      const grpToday = localClock(now, grp.timezone || "UTC").date;
      const { data: plan } = await admin
        .from("group_wird_plans")
        .select("id")
        .eq("group_id", grp.id)
        .lte("effective_date", grpToday)
        .limit(1);
      if (!plan?.length) continue;

      const { data: completion } = await admin
        .from("wird_completions")
        .select("id")
        .eq("group_id", grp.id)
        .eq("user_id", userId)
        .eq("wird_date", grpToday)
        .limit(1);
      if (completion?.length) continue;

      pendingGroup = { id: grp.id, name: grp.name, today: grpToday };
      break;
    }

    if (!pendingGroup) continue;

    await admin.from("notifications").insert({
      user_id: userId,
      kind: "wird_reminder",
      title: "Time for your daily wird",
      body: `A calm moment to read today's wird in "${pendingGroup.name}".`.slice(0, 300),
      group_id: pendingGroup.id,
      data: {
        group_name: pendingGroup.name,
        wird_date: localDate,
      },
    });
    notified += 1;

    for (const pushToken of tokensByUser.get(userId) ?? []) {
      expoMessages.push({
        to: pushToken,
        title: "Time for your daily wird",
        body: `A calm moment to read today's wird in "${pendingGroup.name}".`,
        data: { groupId: pendingGroup.id, route: `/quran?groupId=${pendingGroup.id}` },
        sound: null,
      });
    }
  }

  // Send in chunks of 100 as recommended by Expo Push API.
  for (let i = 0; i < expoMessages.length; i += 100) {
    const chunk = expoMessages.slice(i, i + 100);
    await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(chunk),
    });
  }

  return new Response(
    JSON.stringify({
      checked: prefs.length,
      due: dueUsers.length,
      notified,
      pushesSent: expoMessages.length,
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    },
  );
});
