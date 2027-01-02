import type { AppNotification } from "@/types/domain";

export function notificationText(item: AppNotification, isAr: boolean): { title: string; body: string } {
  const name = item.actorName ?? (isAr ? "أحد المستخدمين" : "Someone");
  switch (item.kind) {
    case "friend_request":
      return isAr
        ? { title: "طلب صداقة جديد", body: `طلب صداقة من ${name}` }
        : { title: "New friend request", body: `${name} sent you a friend request` };
    case "friend_accepted":
      return isAr
        ? { title: "تم قبول طلب الصداقة", body: `${name} ضمن أصدقائك الآن` }
        : { title: "Friend request accepted", body: `${name} is now your friend` };
    case "group_invite": {
      const group = item.groupName ? ` «${item.groupName}»` : "";
      return isAr
        ? { title: "دعوة لمجموعة", body: `دعوة من ${name} للانضمام إلى مجموعة${group}` }
        : { title: "Group invitation", body: `${name} invited you to a group${group}` };
    }
    default:
      return { title: item.title, body: item.body };
  }
}

export function notificationRoute(kind: AppNotification["kind"]): "/(tabs)/friends" | "/(tabs)/groups" | null {
  if (kind === "friend_request" || kind === "friend_accepted") return "/(tabs)/friends";
  if (kind === "group_invite") return "/(tabs)/groups";
  return null;
}
