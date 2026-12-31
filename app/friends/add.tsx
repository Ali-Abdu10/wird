import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import {
  Avatar,
  Card,
  EmptyState,
  FeedbackBanner,
  PrimaryButton,
  Screen,
  ScreenHeader,
  SearchInput,
  Skeleton,
} from "@/components/ui";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";
import {
  listFriendships,
  searchUsersByUsername,
  sendFriendRequest,
} from "@/services/supabase/social";
import { spacing, typography } from "@/theme";
import type { FriendshipStatus, PublicUserSummary } from "@/types/domain";
import { useColors } from "@/hooks/use-colors";

export default function AddFriendsScreen() {
  const { session } = useAuth();
  const { language, isRTL } = useLocalization();
  const isAr = language === "ar";
  const colors = useColors();
  const userId = session?.user?.id ?? "";
  const textAlign = isRTL ? "right" : "left";
  const writingDirection = isRTL ? "rtl" : "ltr";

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
      <Screen keyboardAvoiding>
        <View style={{ gap: spacing.xxl }}>
          <ScreenHeader
            showBack
            eyebrow={isAr ? "انمُ بهدوء" : "Grow gently"}
            title={isAr ? "إضافة أصدقاء" : "Add friends"}
          />

          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, textAlign, writingDirection },
            ]}
          >
            {isAr
              ? "ابحث باسم المستخدم (حرفان على الأقل). تبقى الطلبات خاصة."
              : "Search by username (minimum 2 characters). Requests stay private."}
          </Text>

          <SearchInput
            value={query}
            onChangeText={setQuery}
            placeholder={isAr ? "ابحث باسم المستخدم" : "Search a username"}
          />

          {feedback ? <FeedbackBanner message={feedback} tone="success" /> : null}
          {error ? <FeedbackBanner message={error} tone="error" /> : null}

          {loading ? (
            <Card>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                <Skeleton height={44} width={44} borderRadius={22} />
                <View style={{ flex: 1, gap: spacing.sm }}>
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
            <View style={{ gap: spacing.md }}>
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
                  <Card key={user.id} style={{ gap: spacing.md }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                      <Avatar
                        initials={initials}
                        tone="primary"
                        size={44}
                        imageUrl={user.avatarUrl}
                      />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text
                          style={[
                            typography.bodyStrong,
                            { color: colors.textPrimary, textAlign, writingDirection },
                          ]}
                        >
                          {user.displayName}
                        </Text>
                        <Text
                          style={[
                            typography.caption,
                            { color: colors.textSecondary, textAlign, writingDirection },
                          ]}
                        >
                          @{user.username}
                        </Text>
                      </View>
                    </View>
                    <PrimaryButton
                      title={actionTitle}
                      loading={busyId === user.id}
                      disabled={isUnavailable}
                      onPress={() => void send(user)}
                    />
                  </Card>
                );
              })}
            </View>
          )}
        </View>
      </Screen>
    </AuthGuard>
  );
}
