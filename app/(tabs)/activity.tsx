import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { Card, EmptyState, SecondaryButton, SectionHeader } from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { listActivityEvents } from "@/services/supabase/notifications";
import type { ActivityItem } from "@/types/domain";

export default function ActivityScreen() {
  const { session } = useAuth();
  const colors = useColors();
  const userId = session?.user?.id ?? "";
  const [events, setEvents] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await listActivityEvents(50);
    if (result.error) {
      setError(result.error);
      setEvents([]);
    } else {
      setEvents(result.data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  return (
    <AppScreen>
      <View className="gap-6">
        <View>
          <Text className="text-sm font-bold uppercase tracking-[2px] text-primary">
            Your rhythm
          </Text>
          <Text className="text-3xl font-bold text-foreground">Activity</Text>
          <Text className="mt-1 text-sm text-muted">
            Verified activity across you and your private reading groups.
          </Text>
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
        ) : events.length > 0 ? (
          <View>
            <SectionHeader title="Recent events" />
            <Card className="gap-3">
              {events.map((event) => (
                <View
                  key={event.id}
                  className="flex-row items-center gap-3 border-b border-border pb-3 last:border-b-0 last:pb-0"
                >
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-primary/10">
                    <Ionicons name="checkmark-circle-outline" size={18} color="#176B5B" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-foreground">
                      {event.userId === userId ? "You" : `Member ${event.userId.slice(0, 8)}`}
                    </Text>
                    <Text className="text-xs text-muted">{event.summary}</Text>
                  </View>
                  <Text className="text-xs text-muted">{event.createdAt.slice(0, 10)}</Text>
                </View>
              ))}
            </Card>
          </View>
        ) : (
          <EmptyState
            icon="calendar-outline"
            title="No activity yet"
            description="Complete a daily wird in one of your groups to start building your timeline."
          />
        )}
      </View>
    </AppScreen>
  );
}
