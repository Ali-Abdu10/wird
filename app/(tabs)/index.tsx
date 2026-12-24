import { Ionicons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import { useState } from "react";
import { Image, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import {
  Avatar,
  Card,
  IconButton,
  Pill,
  ProgressBar,
  SectionHeader,
} from "@/components/ui/wird-ui";
import { mockFriends, mockGroups } from "@/features/mock-data";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";

const logoIcon = require("@/assets/images/wird-logo-mark.png");

const weekDays = [
  { labelAr: "ح", labelEn: "S", done: true },
  { labelAr: "ن", labelEn: "M", done: true },
  { labelAr: "ث", labelEn: "T", done: true },
  { labelAr: "ر", labelEn: "W", done: true },
  { labelAr: "خ", labelEn: "T", done: true },
  { labelAr: "ج", labelEn: "F", done: false },
  { labelAr: "س", labelEn: "S", done: true },
];

export default function HomeScreen() {
  const [completed, setCompleted] = useState(false);
  const colors = useColors();
  const { language } = useLocalization();
  const isAr = language === "ar";

  return (
    <AppScreen>
      <View className="gap-7">
        {/* Greeting Header */}
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <View
              style={{
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.16,
                shadowRadius: 8,
                elevation: 3,
              }}
              className="h-12 w-12 items-center justify-center"
            >
              <Image
                source={logoIcon}
                className="h-full w-full"
                resizeMode="contain"
                accessibilityLabel="WIRD"
              />
            </View>
            <View className="gap-0.5">
              <Text className="text-sm text-muted">
                {isAr ? "صباح الخير،" : "Good morning,"}
              </Text>
              <Text className="text-xl font-bold text-foreground">
                {isAr ? "سعدية" : "Sadiya"}
              </Text>
            </View>
          </View>
          <IconButton
            icon="notifications-outline"
            accessibilityLabel={isAr ? "الإشعارات" : "Notifications"}
            onPress={() => router.push("/notifications" as never)}
          />
        </View>

        {/* Daily Reflection Headline */}
        <View className="gap-1.5">
          <Text className="text-sm font-bold text-primary">
            {isAr ? "الأحد، 20 ديسمبر" : "Sunday, December 20"}
          </Text>
          <Text className="text-3xl font-bold leading-tight text-foreground">
            {isAr
              ? "قراءة يسيرة،\nوثبات يدوم."
              : "A little reading,\na lot of steadiness."}
          </Text>
        </View>

        {/* Hero Card: Today's Wird */}
        <Card variant="hero" className="gap-5">
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1 gap-1">
              <Text className="text-xs font-bold uppercase tracking-[1.5px] text-primary">
                {isAr ? "وِرد اليوم" : "TODAY'S WIRD"}
              </Text>
              <Text className="text-2xl font-bold text-foreground">
                {isAr ? "نصف جزء" : "Half Juz"}
              </Text>
              <Text className="text-sm text-muted">
                {isAr
                  ? "وِرد العائلة · 8 أعضاء"
                  : "Family Wird · 8 members"}
              </Text>
            </View>
            <Pill
              label={
                completed
                  ? isAr
                    ? "مكتمل"
                    : "Completed"
                  : isAr
                    ? "قيد القراءة"
                    : "In progress"
              }
              tone={completed ? "success" : "accent"}
            />
          </View>

          <View className="gap-2">
            <View className="flex-row justify-between">
              <Text className="text-sm font-bold text-foreground">
                {completed
                  ? isAr
                    ? "اكتمل 100%"
                    : "100% complete"
                  : isAr
                    ? "4 من 10 صفحات"
                    : "4 of 10 pages"}
              </Text>
              <Text className="text-sm font-semibold text-muted">
                {completed
                  ? isAr
                    ? "أحسنت اليوم"
                    : "Done for today"
                  : "40%"}
              </Text>
            </View>
            <ProgressBar
              value={completed ? 100 : 40}
              color={completed ? colors.success : colors.primary}
              height={10}
            />
          </View>

          <View className="flex-row items-center gap-3">
            <Link
              href="/quran"
              className="flex-1 rounded-2xl bg-primary px-4 py-3.5 text-center text-[15px] font-bold text-background"
            >
              {isAr ? "اقرأ وِرد اليوم" : "Read today's wird"}
            </Link>
            <IconButton
              icon={completed ? "checkmark-circle" : "checkmark-circle-outline"}
              filled={completed}
              accessibilityLabel={
                isAr ? "تبديل حالة الإتمام" : "Toggle completion"
              }
              onPress={() => setCompleted((value) => !value)}
            />
          </View>
        </Card>

        {/* Personal Streak Card */}
        <Card variant="elevated" className="gap-4">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-row items-center gap-3">
              <View
                style={{ backgroundColor: `${colors.accent}20` }}
                className="h-12 w-12 items-center justify-center rounded-2xl"
              >
                <Ionicons name="flame" size={24} color={colors.accent} />
              </View>
              <View>
                <Text className="text-sm text-muted">
                  {isAr ? "سلسلة الالتزام" : "Personal streak"}
                </Text>
                <Text className="text-2xl font-bold text-foreground">
                  {isAr ? "12 يوماً" : "12 days"}
                </Text>
              </View>
            </View>
            <Pill
              label={isAr ? "الأفضل 28 يوماً" : "Best 28 days"}
              tone="accent"
            />
          </View>

          <View className="flex-row gap-2">
            {weekDays.map((day, i) => (
              <View key={i} className="flex-1 items-center gap-1.5">
                <View
                  style={{
                    backgroundColor: day.done
                      ? colors.primary
                      : colors.surfaceMuted,
                  }}
                  className="h-2.5 w-full rounded-full"
                />
                <Text className="text-[11px] font-semibold text-muted">
                  {isAr ? day.labelAr : day.labelEn}
                </Text>
              </View>
            ))}
          </View>

          <Text className="text-xs leading-5 text-muted">
            {isAr
              ? "وتيرتك تخصك وحدك؛ حافظ عليها برفق واستمرارية."
              : "Your rhythm is yours. Keep it gentle and steady."}
          </Text>
        </Card>

        {/* Groups Section */}
        <View>
          <SectionHeader
            title={isAr ? "مجموعاتك" : "Your groups"}
            action={isAr ? "عرض الكل" : "See all"}
            href="/(tabs)/groups"
          />
          {mockGroups.slice(0, 2).map((group) => (
            <Link
              href={`/group/${group.id}` as never}
              key={group.id}
              className="mb-3 rounded-2xl border border-border bg-surface p-4"
            >
              <View className="flex-row items-center gap-3">
                <Avatar initials={group.initials} color={group.color} size={42} />
                <View className="flex-1">
                  <Text className="font-bold text-foreground">{group.name}</Text>
                  <Text className="text-xs text-muted">
                    {isAr
                      ? `${group.completed}/${group.members} أتمّوا اليوم`
                      : `${group.completed}/${group.members} completed today`}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="text-base font-bold text-primary">
                    {group.streak}
                  </Text>
                  <Text className="text-[10px] text-muted">
                    {isAr ? "أيام متتالية" : "day streak"}
                  </Text>
                </View>
              </View>
              <View className="mt-3">
                <ProgressBar value={(group.completed / group.members) * 100} />
              </View>
            </Link>
          ))}
        </View>

        {/* Friends Activity Section */}
        <View>
          <SectionHeader
            title={isAr ? "من أصدقائك" : "From your friends"}
            action={isAr ? "عرض الكل" : "See all"}
            href="/(tabs)/friends"
          />
          <Card className="gap-4 p-4">
            {mockFriends.slice(0, 2).map((friend, index) => (
              <View
                key={friend.id}
                style={
                  index > 0
                    ? {
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                        paddingTop: 12,
                      }
                    : undefined
                }
                className="flex-row items-center gap-3"
              >
                <Avatar
                  initials={friend.initials}
                  color={friend.color}
                  size={40}
                  online={friend.online}
                />
                <View className="flex-1">
                  <Text className="font-bold text-foreground">{friend.name}</Text>
                  <Text className="text-xs text-muted">{friend.activity}</Text>
                </View>
                <Pill label={`${friend.streak}d`} tone="primary" />
              </View>
            ))}
          </Card>
        </View>
      </View>
    </AppScreen>
  );
}
