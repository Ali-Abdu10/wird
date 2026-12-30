import { translate, type SupportedLanguage } from "../config/localization";
import type { ActivityItem, AppNotification } from "../types/domain";

export function formatNotificationText(
  notification: Pick<AppNotification, "kind" | "title" | "body" | "data">,
  language: SupportedLanguage,
): { title: string; body: string } {
  const actor = notification.data?.actor_name ?? (language === "ar" ? "صديق" : "Someone");
  const group = notification.data?.group_name ?? (language === "ar" ? "مجموعتك" : "your group");
  const days = notification.data?.days;

  switch (notification.kind) {
    case "friend_request":
      if (notification.data?.actor_name) {
        return {
          title: translate(language, "notifications.friendRequestTitle"),
          body: translate(language, "notifications.friendRequestBody", { name: actor }),
        };
      }
      return { title: notification.title, body: notification.body };
    case "friend_accepted":
      if (notification.data?.actor_name) {
        return {
          title: translate(language, "notifications.friendAcceptedTitle"),
          body: translate(language, "notifications.friendAcceptedBody", { name: actor }),
        };
      }
      return { title: notification.title, body: notification.body };
    case "group_invite":
      if (notification.data?.group_name || notification.data?.actor_name) {
        return {
          title: translate(language, "notifications.groupInviteTitle"),
          body: translate(language, "notifications.groupInviteBody", { name: actor, group }),
        };
      }
      return { title: notification.title, body: notification.body };
    case "streak_milestone":
      if (days) {
        return {
          title: translate(language, "notifications.streakMilestoneTitle", { days }),
          body: translate(language, "notifications.streakMilestoneBody", { days, group }),
        };
      }
      return { title: notification.title, body: notification.body };
    case "wird_reminder":
      if (notification.data?.group_name) {
        return {
          title: translate(language, "notifications.wirdReminderTitle"),
          body: translate(language, "notifications.wirdReminderBody", { group }),
        };
      }
      return { title: notification.title, body: notification.body };
    default:
      return { title: notification.title, body: notification.body };
  }
}

export function formatActivitySummary(
  item: Pick<ActivityItem, "action" | "summary" | "metadata" | "groupName">,
  language: SupportedLanguage,
): string {
  const group = item.metadata?.group_name ?? item.groupName ?? undefined;
  if (item.action === "streak_milestone" && item.metadata?.days) {
    return group
      ? translate(language, "activity.streakMilestoneIn", { days: item.metadata.days, group })
      : translate(language, "activity.streakMilestone", { days: item.metadata.days });
  }
  if (item.action === "wird_completed") {
    return group
      ? translate(language, "activity.wirdCompletedIn", { group })
      : translate(language, "activity.wirdCompleted");
  }
  return item.summary;
}
