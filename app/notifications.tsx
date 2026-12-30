import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { AppScreen } from "@/components/ui/app-screen";
import {
  Card,
  EmptyState,
  IconButton,
  Pill,
  SecondaryButton,
  Skeleton,
} from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import { formatNotificationText } from "@/lib/localized-events";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
} from "@/services/supabase/notifications";
import type { AppNotification, NotificationKind } from "@/types/domain";

function iconForKind(kind: NotificationKind, isRead: boolean): keyof typeof Ionicons.glyphMap {
  switch (kind) {
    case "friend_request":
    case "friend_accepted":
      return isRead ? "people-outline" : "people";
    case "group_invite":
      return isRead ? "people-circle-outline" : "people-circle";
    case "streak_milestone":
      return isRead ? "flame-outline" : "flame";
    case "wird_reminder":
      return isRead ? "alarm-outline" : "alarm";
    default:
      return isRead ? "notifications-outline" : "notifications";
  }
}

export default function NotificationsScreen() {
  const { session } = useAuth();
  const { language, isRTL, t } = useLocalization();
  const colors = useColors();
  const userId = session?.user?.id ?? "";

  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setError(null);
    const result = await listNotifications(userId);
    if (result.error) {
      setError(result.error);
      setItems([]);
    } else {
      setItems(result.data ?? []);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    if (!userId) return;
    return subscribeToNotifications(userId, () => {
      void load();
    });
  }, [userId, load]);

  const unreadCount = items.filter((n) => !n.isRead).length;

  const handleOpenNotification = async (notification: AppNotification) => {
    if (!notification.isRead) {
      const result = await markNotificationRead(notification.id);
      if (result.error) {
        setError(result.error);
      } else {
        setItems((prev) =>
          prev.map((item) => (item.id === notification.id ? { ...item, isRead: true } : item)),
        );
      }
    }

    switch (notification.kind) {
      case "friend_request":
      case "friend_accepted":
        router.push("/(tabs)/friends" as never);
        break;
      case "group_invite":
        router.push("/(tabs)/groups" as never);
        break;
      case "streak_milestone":
        if (notification.groupId) {
          router.push(`/group/${notification.groupId}` as never);
        }
        break;
      case "wird_reminder":
        router.push(
          (notification.groupId ? `/quran?groupId=${notification.groupId}` : "/quran") as never,
        );
        break;
      default:
        break;
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    setError(null);
    setFeedback(null);
    const result = await markAllNotificationsRead();
    setMarkingAll(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setFeedback(t("notifications.allMarkedRead"));
  };

  return (
    <AuthGuard>
      <AppScreen>
        <View className="gap-6">
          <View className="flex-row items-center gap-3">
            <IconButton
              icon={isRTL ? "arrow-forward" : "arrow-back"}
              accessibilityLabel={t("common.back")}
              onPress={() => router.back()}
            />
            <View className="flex-1 gap-0.5">
              <Text className="text-xs font-bold uppercase tracking-[2px] text-primary">
                {t("notifications.eyebrow")}
              </Text>
              <Text className="text-2xl font-bold text-foreground">
                {t("notifications.title")}
              </Text>
            </View>
            <IconButton
              icon="alarm-outline"
              accessibilityLabel={t("notifications.reminderSettings")}
              onPress={() => router.push("/notification-settings" as never)}
            />
          </View>

          {feedback ? (
            <View className="flex-row items-center gap-2 rounded-2xl bg-success/10 p-3.5">
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text className="flex-1 text-sm font-bold text-success">{feedback}</Text>
            </View>
          ) : null}

          {error ? (
            <Card className="gap-3 border-error/30 bg-error/10 p-4">
              <Text className="text-sm leading-5 text-error">{error}</Text>
              <SecondaryButton
                title={t("common.retry")}
                compact
                onPress={() => void load()}
              />
            </Card>
          ) : null}

          {loading ? (
            <Card className="gap-4 p-4">
              {[0, 1, 2].map((i) => (
                <View key={i} className="flex-row items-center gap-3">
                  <Skeleton height={40} width={40} borderRadius={20} />
                  <View className="flex-1 gap-2">
                    <Skeleton height={14} width="55%" />
                    <Skeleton height={12} width="80%" />
                  </View>
                </View>
              ))}
            </Card>
          ) : items.length > 0 ? (
            <Card variant="elevated" className="gap-1 p-4">
              <View className="mb-2 flex-row items-center justify-between gap-2">
                <View className="flex-row items-center gap-2">
                  <Text className="text-lg font-bold text-foreground">
                    {t("notifications.recent")}
                  </Text>
                  {unreadCount > 0 ? (
                    <Pill
                      label={t("notifications.unreadCount", { count: unreadCount })}
                      tone="accent"
                    />
                  ) : null}
                </View>
                {unreadCount > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={markingAll}
                    onPress={() => void handleMarkAllRead()}
                  >
                    <Text className="text-xs font-bold text-primary">
                      {t("notifications.markAllRead")}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
              {items.map((notification, idx) => {
                const localized = formatNotificationText(notification, language);
                return (
                  <Pressable
                    key={notification.id}
                    accessibilityRole="button"
                    onPress={() => void handleOpenNotification(notification)}
                    style={({ pressed }) => [
                      {
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 12,
                        paddingVertical: 14,
                        borderTopWidth: idx > 0 ? 1 : 0,
                        borderTopColor: colors.border,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    <View
                      style={{
                        backgroundColor: notification.isRead
                          ? colors.surfaceMuted
                          : `${colors.primary}16`,
                      }}
                      className="h-10 w-10 items-center justify-center rounded-2xl"
                    >
                      <Ionicons
                        name={iconForKind(notification.kind, notification.isRead)}
                        size={18}
                        color={notification.isRead ? colors.muted : colors.primary}
                      />
                    </View>
                    <View className="flex-1 gap-1">
                      <Text className="font-bold text-foreground">{localized.title}</Text>
                      <Text className="text-xs leading-4 text-muted">{localized.body}</Text>
                    </View>
                    {!notification.isRead ? (
                      <View
                        style={{ backgroundColor: colors.accent }}
                        className="h-2.5 w-2.5 rounded-full"
                      />
                    ) : (
                      <Ionicons name="checkmark-done-outline" size={18} color={colors.muted} />
                    )}
                  </Pressable>
                );
              })}
            </Card>
          ) : (
            <EmptyState
              icon="notifications-off-outline"
              title={t("notifications.emptyTitle")}
              description={t("notifications.emptyBody")}
            />
          )}

          <View
            style={{
              backgroundColor: `${colors.primary}12`,
              borderColor: `${colors.primary}28`,
              borderWidth: 1,
            }}
            className="flex-row gap-3 rounded-3xl p-5"
          >
            <Ionicons name="shield-checkmark-outline" size={22} color={colors.primary} />
            <Text className="flex-1 text-sm leading-6 text-primary">
              {t("notifications.policyBanner")}
            </Text>
          </View>
        </View>
      </AppScreen>
    </AuthGuard>
  );
}
