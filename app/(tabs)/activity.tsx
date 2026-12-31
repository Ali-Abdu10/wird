import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";

import {
  Badge,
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
import { listActivityEvents } from "@/services/supabase/notifications";
import { radii, spacing } from "@/theme";
import type { ActivityItem } from "@/types/domain";

export default function ActivityScreen() {
  const { session } = useAuth();
  const { language } = useLocalization();
  const isAr = language === "ar";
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
    <Screen>
      <View style={{ gap: spacing.xxl }}>
        <ScreenHeader
          eyebrow={isAr ? "وتيرتك" : "Your rhythm"}
          title={isAr ? "النشاط" : "Activity"}
          subtitle={
            isAr
              ? "سجل موثّق لك ولمجموعاتك الخاصة."
              : "Verified activity across you and your private reading groups."
          }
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
          <View style={{ gap: spacing.md }}>
            <Skeleton height={18} width="35%" />
            <Card style={{ gap: spacing.lg }}>
              {[0, 1, 2].map((item) => (
                <View key={item} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                  <Skeleton height={40} width={40} borderRadius={radii.control} />
                  <View style={{ flex: 1, gap: spacing.sm }}>
                    <Skeleton height={14} width="45%" />
                    <Skeleton height={12} width="70%" />
                  </View>
                </View>
              ))}
            </Card>
          </View>
        ) : events.length > 0 ? (
          <View>
            <SectionHeader
              title={isAr ? "أحدث الإنجازات" : "Recent events"}
            />
            <Card padded={false}>
              {events.map((event, idx) => (
                <ListItem
                  key={event.id}
                  divider={idx > 0}
                  title={
                    event.userId === userId
                      ? isAr
                        ? "أنت"
                        : "You"
                      : isAr
                        ? `عضو ${event.userId.slice(0, 8)}`
                        : `Member ${event.userId.slice(0, 8)}`
                  }
                  subtitle={event.summary}
                  leading={
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: radii.sm + 2,
                        backgroundColor: colors.primarySoft,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={20}
                        color={colors.primaryText}
                      />
                    </View>
                  }
                  trailing={
                    <Badge label={event.createdAt.slice(0, 10)} tone="neutral" />
                  }
                />
              ))}
            </Card>
          </View>
        ) : (
          <EmptyState
            icon="calendar-outline"
            title={isAr ? "لا يوجد نشاط بعد" : "No activity yet"}
            description={
              isAr
                ? "أتمّ وِردك اليومي في إحدى مجموعاتك ليبدأ سجلك بالظهور هنا."
                : "Complete a daily wird in one of your groups to start building your timeline."
            }
          />
        )}
      </View>
    </Screen>
  );
}
