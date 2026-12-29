import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import {
  Avatar,
  Card,
  EmptyState,
  Pill,
  SecondaryButton,
  SectionHeader,
  Skeleton,
} from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { shortInitials } from "@/lib/format";
import { useLocalization } from "@/lib/localization-provider";
import { formatActivitySummary } from "@/lib/localized-events";
import { listActivityEvents, subscribeToActivity } from "@/services/supabase/notifications";
import type { ActivityItem } from "@/types/domain";

export default function ActivityScreen() {
  const { session } = useAuth();
  const { language, t } = useLocalization();
  const colors = useColors();
  const userId = session?.user?.id ?? "";

  const [events, setEvents] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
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

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useEffect(() => {
    return subscribeToActivity(() => {
      void load();
    });
  }, [load]);

  return (
    <AppScreen>
      <View className="gap-6">
        <View className="gap-1.5">
          <Text className="text-xs font-bold uppercase tracking-[2px] text-primary">
            {t("activity.eyebrow")}
          </Text>
          <Text className="text-3xl font-bold text-foreground">
            {t("activity.title")}
          </Text>
          <Text className="text-sm leading-6 text-muted">
            {t("activity.subtitle")}
          </Text>
        </View>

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
          <View className="gap-3">
            <Skeleton height={18} width="35%" />
            <Card className="gap-4 p-4">
              {[0, 1, 2].map((item) => (
                <View key={item} className="flex-row items-center gap-3">
                  <Skeleton height={40} width={40} borderRadius={20} />
                  <View className="flex-1 gap-2">
                    <Skeleton height={14} width="45%" />
                    <Skeleton height={12} width="70%" />
                  </View>
                </View>
              ))}
            </Card>
          </View>
        ) : events.length > 0 ? (
          <View>
            <SectionHeader title={t("activity.recent")} />
            <Card variant="elevated" className="gap-1 p-4">
              {events.map((event, idx) => {
                const isSelf = event.userId === userId;
                const actorName = isSelf
                  ? t("common.you")
                  : event.displayName ?? `Member ${event.userId.slice(0, 8)}`;
                const isMilestone = event.action === "streak_milestone";
                return (
                  <View
                    key={event.id}
                    style={
                      idx > 0
                        ? { borderTopWidth: 1, borderTopColor: colors.border }
                        : undefined
                    }
                    className="flex-row items-center gap-3 py-3.5"
                  >
                    {event.displayName ? (
                      <Avatar
                        initials={shortInitials(event.userId, event.displayName)}
                        color={isMilestone ? colors.accent : colors.primary}
                        size={40}
                        imageUrl={event.avatarUrl}
                      />
                    ) : (
                      <View
                        style={{
                          backgroundColor: isMilestone
                            ? `${colors.accent}22`
                            : `${colors.primary}16`,
                        }}
                        className="h-10 w-10 items-center justify-center rounded-2xl"
                      >
                        <Ionicons
                          name={isMilestone ? "flame" : "checkmark-circle-outline"}
                          size={20}
                          color={isMilestone ? colors.accent : colors.primary}
                        />
                      </View>
                    )}
                    <View className="flex-1 gap-0.5">
                      <Text className="text-sm font-bold text-foreground">{actorName}</Text>
                      <Text className="text-xs leading-4 text-muted">
                        {formatActivitySummary(event, language)}
                      </Text>
                    </View>
                    <Pill
                      label={
                        isMilestone && event.metadata?.days
                          ? t("activity.milestoneBadge", { days: event.metadata.days })
                          : event.createdAt.slice(0, 10)
                      }
                      tone={isMilestone ? "accent" : "neutral"}
                    />
                  </View>
                );
              })}
            </Card>
          </View>
        ) : (
          <EmptyState
            icon="calendar-outline"
            title={t("activity.emptyTitle")}
            description={t("activity.emptyBody")}
          />
        )}
      </View>
    </AppScreen>
  );
}
