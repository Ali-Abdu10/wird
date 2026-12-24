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
  SecondaryButton,
  SectionHeader,
  Skeleton,
} from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import {
  listNotifications,
  markNotificationRead,
} from "@/services/supabase/notifications";
import type { AppNotification } from "@/types/domain";

export default function NotificationsScreen() {
  const { session } = useAuth();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const userId = session?.user?.id ?? "";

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
      <AppScreen>
        <View className="gap-6">
          <View className="flex-row items-center gap-3">
            <IconButton
              icon={isRTL ? "arrow-forward" : "arrow-back"}
              accessibilityLabel={isAr ? "رجوع" : "Back"}
              onPress={() => router.back()}
            />
            <View className="flex-1 gap-0.5">
              <Text className="text-xs font-bold uppercase tracking-[2px] text-primary">
                {isAr ? "ابقَ قريباً" : "Stay close"}
              </Text>
              <Text className="text-2xl font-bold text-foreground">
                {isAr ? "الإشعارات" : "Notifications"}
              </Text>
            </View>
          </View>

          {error ? (
            <Card className="gap-3 border-error/30 bg-error/10 p-4">
              <Text className="text-sm leading-5 text-error">{error}</Text>
              <SecondaryButton
                title={isAr ? "إعادة المحاولة" : "Retry"}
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
              <SectionHeader title={isAr ? "الأحدث" : "Recent"} />
              {items.map((notification, idx) => (
                <Pressable
                  key={notification.id}
                  accessibilityRole="button"
                  onPress={() => {
                    if (!notification.isRead) {
                      void handleMarkRead(notification.id);
                    }
                  }}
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
                      name={
                        notification.isRead
                          ? "notifications-outline"
                          : "notifications"
                      }
                      size={18}
                      color={
                        notification.isRead ? colors.muted : colors.primary
                      }
                    />
                  </View>
                  <View className="flex-1 gap-1">
                    <Text className="font-bold text-foreground">
                      {notification.title}
                    </Text>
                    <Text className="text-xs leading-4 text-muted">
                      {notification.body}
                    </Text>
                  </View>
                  {!notification.isRead ? (
                    <View
                      style={{ backgroundColor: colors.accent }}
                      className="h-2.5 w-2.5 rounded-full"
                    />
                  ) : (
                    <Ionicons
                      name="checkmark-done-outline"
                      size={18}
                      color={colors.muted}
                    />
                  )}
                </Pressable>
              ))}
            </Card>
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

          <View
            style={{
              backgroundColor: `${colors.primary}12`,
              borderColor: `${colors.primary}28`,
              borderWidth: 1,
            }}
            className="flex-row gap-3 rounded-3xl p-5"
          >
            <Ionicons
              name="shield-checkmark-outline"
              size={22}
              color={colors.primary}
            />
            <Text className="flex-1 text-sm leading-6 text-primary">
              {isAr
                ? "تقتصر إشعارات وِرد على التذكيرات المفيدة، الدعوات، والتشجيع من دوائرك الخاصة فقط."
                : "Notifications in WIRD are limited to helpful reminders, invitations, and encouragement from your private circles."}
            </Text>
          </View>
        </View>
      </AppScreen>
    </AuthGuard>
  );
}
