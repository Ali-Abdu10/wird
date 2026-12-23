import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { AppScreen } from "@/components/ui/app-screen";
import { Card, EmptyState, SecondaryButton, SectionHeader } from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { listNotifications, markNotificationRead } from "@/services/supabase/notifications";
import type { AppNotification } from "@/types/domain";

export default function NotificationsScreen() {
  const { session } = useAuth();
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
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)));
  };

  return (
    <AuthGuard>
      <AppScreen>
        <View className="gap-6">
          <View>
            <Text className="text-sm font-bold uppercase tracking-[2px] text-primary">
              Stay close
            </Text>
            <Text className="text-3xl font-bold text-foreground">Notifications</Text>
          </View>

          {error ? (
            <View className="gap-2 rounded-2xl bg-error/10 p-3">
              <Text className="text-sm text-error">{error}</Text>
              <SecondaryButton title="Retry" compact onPress={() => void load()} />
            </View>
          ) : null}

          {loading ? (
            <View className="items-center py-8">
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : items.length > 0 ? (
            <Card className="gap-1">
              <SectionHeader title="Recent" />
              {items.map((notification) => (
                <Pressable
                  key={notification.id}
                  onPress={() => {
                    if (!notification.isRead) void handleMarkRead(notification.id);
                  }}
                  className="flex-row items-center gap-3 border-b border-border py-4 last:border-b-0"
                >
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                    <Ionicons name="notifications-outline" size={18} color="#176B5B" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-bold text-foreground">{notification.title}</Text>
                    <Text className="mt-1 text-xs leading-4 text-muted">{notification.body}</Text>
                  </View>
                  {!notification.isRead ? (
                    <View className="h-2.5 w-2.5 rounded-full bg-primary" />
                  ) : (
                    <Ionicons name="checkmark-done-outline" size={18} color="#8A9298" />
                  )}
                </Pressable>
              ))}
            </Card>
          ) : (
            <EmptyState
              icon="notifications-off-outline"
              title="All caught up"
              description="Helpful reminders, invitations, and encouragement from your private circles will appear here."
            />
          )}

          <View className="flex-row gap-3 rounded-3xl bg-primary/10 p-5">
            <Ionicons name="shield-checkmark-outline" size={22} color="#176B5B" />
            <Text className="flex-1 text-sm leading-5 text-primary">
              Notifications in WIRD are limited to helpful reminders, invitations, and
              encouragement from your private circles.
            </Text>
          </View>
        </View>
      </AppScreen>
    </AuthGuard>
  );
}
