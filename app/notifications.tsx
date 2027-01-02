import { Ionicons } from "@expo/vector-icons";
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { notificationRoute, notificationText } from "@/features/notifications/content";
import { Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import {
  Card,
  EmptyState,
  FeedbackBanner,
  ListItem,
  Screen,
  ScreenHeader,
  SectionHeader,
  Skeleton,
} from "@/components/ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import {
  listNotifications,
  markNotificationRead,
} from "@/services/supabase/notifications";
import { radii, spacing, typography } from "@/theme";
import type { AppNotification } from "@/types/domain";

export default function NotificationsScreen() {
  const { session } = useAuth();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const userId = session?.user?.id ?? "";
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const result = await listNotifications();
    if (result.error) {
      setError(result.error);
      setItems([]);
    } else {
      setItems(result.data ?? []);
    }
    setLoading(false);
  }, [userId]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const handleMarkRead = async (id: string) => {
    const result = await markNotificationRead(id);
    if (result.error) {
      setError(result.error);
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)),
    );
  };

  return (
    <AuthGuard>
      <Screen>
        <View style={{ gap: spacing.xxl }}>
          <ScreenHeader
            showBack
            eyebrow={isAr ? "ابقَ قريباً" : "Stay close"}
            title={isAr ? "الإشعارات" : "Notifications"}
          />

          {error ? (
            <FeedbackBanner
              message={error}
              tone="error"
              actionLabel={isAr ? "إعادة المحاولة" : "Retry"}
              onAction={() => void load()}
            />
          ) : null}

          {loading ? (
            <Card style={{ gap: spacing.lg }}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                  <Skeleton height={40} width={40} borderRadius={radii.control} />
                  <View style={{ flex: 1, gap: spacing.sm }}>
                    <Skeleton height={14} width="55%" />
                    <Skeleton height={12} width="80%" />
                  </View>
                </View>
              ))}
            </Card>
          ) : items.length > 0 ? (
            <View>
              <SectionHeader title={isAr ? "الأحدث" : "Recent"} />
              <Card padded={false}>
                {items.map((notification, idx) => (
                  <ListItem
                    key={notification.id}
                    divider={idx > 0}
                    title={notificationText(notification, isAr).title}
                    subtitle={notificationText(notification, isAr).body}
                    onPress={() => {
                      if (!notification.isRead) {
                        void handleMarkRead(notification.id);
                      }
                      const route = notificationRoute(notification.kind);
                      if (route) router.navigate(route as never);
                    }}
                    leading={
                      <View
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: radii.sm + 2,
                          backgroundColor: notification.isRead
                            ? colors.surfaceSecondary
                            : colors.primarySoft,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Ionicons
                          name={
                            notification.isRead
                              ? "notifications-outline"
                              : "notifications"
                          }
                          size={18}
                          color={
                            notification.isRead
                              ? colors.textSecondary
                              : colors.primaryText
                          }
                        />
                      </View>
                    }
                    trailing={
                      !notification.isRead ? (
                        <View
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: radii.pill,
                            backgroundColor: colors.brass,
                          }}
                        />
                      ) : (
                        <Ionicons
                          name="checkmark-done-outline"
                          size={18}
                          color={colors.textSecondary}
                        />
                      )
                    }
                  />
                ))}
              </Card>
            </View>
          ) : (
            <EmptyState
              icon="notifications-off-outline"
              title={isAr ? "كل شيء محدّث" : "All caught up"}
              description={
                isAr
                  ? "ستظهر هنا التذكيرات اللطيفة، الدعوات، والتشجيع من دوائرك الخاصة."
                  : "Helpful reminders, invitations, and encouragement from your private circles will appear here."
              }
            />
          )}

          <Card variant="subtle" style={{ flexDirection: "row", gap: spacing.md, alignItems: "flex-start" }}>
            <Ionicons
              name="shield-checkmark-outline"
              size={20}
              color={colors.primaryText}
              style={{ marginTop: 2 }}
            />
            <Text
              style={[
                typography.caption,
                { flex: 1, color: colors.textSecondary, textAlign, writingDirection },
              ]}
            >
              {isAr
                ? "تقتصر إشعارات وِرد على التذكيرات المفيدة، الدعوات، والتشجيع من دوائرك الخاصة فقط."
                : "Notifications in WIRD are limited to helpful reminders, invitations, and encouragement from your private circles."}
            </Text>
          </Card>
        </View>
      </Screen>
    </AuthGuard>
  );
}
