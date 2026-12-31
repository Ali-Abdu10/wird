import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import {
  Card,
  EmptyState,
  Pill,
  SecondaryButton,
  SectionHeader,
  Skeleton,
} from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import { listActivityEvents } from "@/services/supabase/notifications";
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
    <AppScreen>
      <View className="gap-6">
        <View className="gap-2">
          <Text className="text-[11px] font-bold uppercase tracking-[2.5px] text-accent">
            {isAr ? "وتيرتك" : "YOUR RHYTHM"}
          </Text>
          <Text className="text-[34px] font-bold leading-[42px] tracking-[-0.8px] text-foreground">
            {isAr ? "النشاط" : "Activity"}
          </Text>
          <Text className="text-sm leading-6 text-muted">
            {isAr
              ? "سجل موثّق لك ولمجموعاتك الخاصة."
              : "Verified activity across you and your private reading groups."}
          </Text>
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
            <SectionHeader
              title={isAr ? "أحدث الإنجازات" : "Recent events"}
            />
            <Card variant="elevated" className="gap-1 p-4">
              {events.map((event, idx) => (
                <View
                  key={event.id}
                  style={
                    idx > 0
                      ? { borderTopWidth: 1, borderTopColor: colors.border }
                      : undefined
                  }
                  className="flex-row items-center gap-3 py-3.5"
                >
                  <View
                    style={{ backgroundColor: `${colors.primary}16` }}
                    className="h-10 w-10 items-center justify-center rounded-2xl"
                  >
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={20}
                      color={colors.primary}
                    />
                  </View>
                  <View className="flex-1 gap-0.5">
                    <Text className="text-sm font-bold text-foreground">
                      {event.userId === userId
                        ? isAr
                          ? "أنت"
                          : "You"
                        : isAr
                          ? `عضو ${event.userId.slice(0, 8)}`
                          : `Member ${event.userId.slice(0, 8)}`}
                    </Text>
                    <Text className="text-xs leading-4 text-muted">
                      {event.summary}
                    </Text>
                  </View>
                  <Pill label={event.createdAt.slice(0, 10)} tone="neutral" />
                </View>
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
    </AppScreen>
  );
}
