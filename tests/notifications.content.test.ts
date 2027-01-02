import { describe, expect, it } from "vitest";
import { notificationRoute, notificationText } from "../features/notifications/content";
import type { AppNotification } from "../types/domain";

const invite: AppNotification = {
  id: "1", userId: "u", kind: "group_invite", title: "WIRD", body: "", groupId: "g",
  isRead: false, createdAt: "2027-01-02T00:00:00Z", actorName: "سارة", groupName: "الفجر",
};

describe("in-app notifications", () => {
  it("builds text in the reader's language", () => {
    expect(notificationText(invite, true).body).toContain("سارة");
    expect(notificationText(invite, false).body).toBe("سارة invited you to a group «الفجر»");
  });
  it("routes each kind to its tab", () => {
    expect(notificationRoute("group_invite")).toBe("/(tabs)/groups");
    expect(notificationRoute("friend_request")).toBe("/(tabs)/friends");
  });
});
