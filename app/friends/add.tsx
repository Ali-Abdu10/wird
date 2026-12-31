import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { AppScreen } from "@/components/ui/app-screen";
import {
  Avatar,
  Card,
  EmptyState,
  IconButton,
  PrimaryButton,
  SearchField,
  Skeleton,
} from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { shortInitials } from "@/lib/format";
import { useLocalization } from "@/lib/localization-provider";
import {
  listFriendships,
  searchUsersByUsername,
  sendFriendRequest,
} from "@/services/supabase/social";
import type { FriendshipStatus, PublicUserSummary } from "@/types/domain";

export default function AddFriendsScreen() {
  const { session } = useAuth();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const userId = session?.user?.id ?? "";

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PublicUserSummary[]>([]);
  const [relationshipStatus, setRelationshipStatus] = useState<
    Record<string, { status: FriendshipStatus; canRetry: boolean }>
  >({});
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (userId) {
        void listFriendships(userId).then((response) => {
          if (!active || response.error) return;
          const next: Record<string, { status: FriendshipStatus; canRetry: boolean }> = {};
          for (const friendship of response.data ?? []) {
            const peerId = friendship.requesterId === userId
              ? friendship.addresseeId
              : friendship.requesterId;
            next[peerId] = {
              status: friendship.status,
              canRetry: friendship.status === "rejected" && friendship.requesterId === userId,
            };
          }
          setRelationshipStatus(next);
        });
      }
      return () => { active = false; };
    }, [userId]),
  );

  useEffect(() => {
    let active = true;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      const clearTimer = setTimeout(() => {
        if (!active) return;
        setResults([]);
        setLoading(false);
      }, 0);
      return () => {
        active = false;
        clearTimeout(clearTimer);
      };
    }

    const timer = setTimeout(async () => {
      if (!active) return;
      setLoading(true);
      setError(null);
      const response = await searchUsersByUsername(trimmed);
      if (!active) return;
      setLoading(false);
      if (response.error) {
        setError(response.error);
        setResults([]);
      } else {
        setResults(response.data ?? []);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const send = async (target: PublicUserSummary) => {
    const relationship = relationshipStatus[target.id];
    const currentStatus = relationship?.status;
    if (
      !userId ||
      busyId === target.id ||
      currentStatus === "pending" ||
      currentStatus === "accepted" ||
      currentStatus === "blocked" ||
      (currentStatus === "rejected" && !relationship?.canRetry)
    ) return;
    setBusyId(target.id);
    setError(null);
    setFeedback(null);
    const response = await sendFriendRequest(userId, target.id);
    setBusyId(null);
    if (response.error) {
      setError(response.error);
      return;
    }
    setRelationshipStatus((prev) => ({
      ...prev,
      [target.id]: { status: "pending", canRetry: false },
    }));
    setFeedback(
      isAr
        ? `تم إرسال طلب صداقة إلى @${target.username}.`
        : `Friend request sent to @${target.username}.`,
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
              <Text className="text-[11px] font-bold uppercase tracking-[2.5px] text-accent">
                {isAr ? "انمُ بهدوء" : "Grow gently"}
              </Text>
              <Text className="text-[26px] font-bold leading-[34px] tracking-[-0.4px] text-foreground">
                {isAr ? "إضافة أصدقاء" : "Add friends"}
              </Text>
            </View>
          </View>

          <Text className="text-sm leading-6 text-muted">
            {isAr
              ? "ابحث باسم المستخدم (حرفان على الأقل). تبقى الطلبات خاصة."
              : "Search by username (minimum 2 characters). Requests stay private."}
          </Text>

          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder={isAr ? "ابحث باسم المستخدم" : "Search a username"}
          />

          {feedback ? (
            <View className="flex-row items-center gap-2 rounded-2xl bg-success/10 p-3.5">
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text className="flex-1 text-sm font-bold text-success">
                {feedback}
              </Text>
            </View>
          ) : null}

          {error ? (
            <View className="rounded-2xl bg-error/10 p-3.5">
              <Text className="text-sm text-error">{error}</Text>
            </View>
          ) : null}

          {loading ? (
            <Card className="gap-3 p-4">
              <View className="flex-row items-center gap-3">
                <Skeleton height={46} width={46} borderRadius={23} />
                <View className="flex-1 gap-2">
                  <Skeleton height={16} width="50%" />
                  <Skeleton height={12} width="35%" />
                </View>
              </View>
            </Card>
          ) : query.trim().length >= 2 && results.length === 0 ? (
            <EmptyState
              icon="search-outline"
              title={isAr ? "لا توجد نتائج" : "No one found"}
              description={
                isAr ? "جرّب اسم مستخدم آخر." : "Try a different username."
              }
            />
          ) : (
            <View className="gap-3">
              {results.map((user) => {
                const initials =
                  user.displayName.slice(0, 2).toUpperCase() || "U";
                const relationship = relationshipStatus[user.id];
                const status = relationship?.status;
                const isUnavailable =
                  status === "pending" ||
                  status === "accepted" ||
                  status === "blocked" ||
                  (status === "rejected" && !relationship?.canRetry);
                const actionTitle = status === "accepted"
                  ? isAr ? "صديق" : "Friends"
                  : status === "pending"
                    ? isAr ? "طلب معلّق" : "Pending"
                    : status === "blocked"
                      ? isAr ? "غير متاح" : "Unavailable"
                      : status === "rejected"
                        ? relationship?.canRetry
                          ? isAr ? "إعادة الإرسال" : "Resend"
                          : isAr ? "مرفوض" : "Declined"
                        : isAr ? "إضافة" : "Add";
                return (
                  <Card key={user.id} className="p-4">
                    <View className="flex-row items-center gap-3">
                      <Avatar
                        initials={initials}
                        color={colors.primary}
                        size={46}
                        imageUrl={user.avatarUrl}
                      />
                      <View className="flex-1">
                        <Text className="font-bold text-foreground">
                          {user.displayName}
                        </Text>
                        <Text className="text-xs text-muted">
                          @{user.username}
                        </Text>
                      </View>
                      <PrimaryButton
                        title={
                          actionTitle
                        }
                        compact
                        loading={busyId === user.id}
                        disabled={isUnavailable}
                        onPress={() => void send(user)}
                      />
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </View>
      </AppScreen>
    </AuthGuard>
  );
}
