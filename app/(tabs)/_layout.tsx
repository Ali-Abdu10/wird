import { Redirect, Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HapticTab } from "@/components/haptic-tab";
import { Ionicons } from "@expo/vector-icons";
import { Platform } from "react-native";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";

export default function TabLayout() {
  const { status } = useAuth();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const bottomPadding = Platform.OS === "web" ? 12 : Math.max(insets.bottom, 8);
  const tabBarHeight = 56 + bottomPadding;

  if (status === "loading") return null;
  if (status !== "authenticated") return <Redirect href="/(auth)/welcome" />;
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.tint,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle: {
          paddingTop: 8,
          paddingBottom: bottomPadding,
          height: tabBarHeight,
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          borderTopWidth: 0.5,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "WIRD",
          tabBarIcon: ({ color }) => <Ionicons size={22} name="home-outline" color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="friends"
        options={{ title: "Friends", tabBarIcon: ({ color }) => <Ionicons size={22} name="people-outline" color={String(color)} /> }}
      />
      <Tabs.Screen
        name="groups"
        options={{ title: "Groups", tabBarIcon: ({ color }) => <Ionicons size={22} name="people-circle-outline" color={String(color)} /> }}
      />
      <Tabs.Screen
        name="activity"
        options={{ title: "Activity", tabBarIcon: ({ color }) => <Ionicons size={22} name="calendar-outline" color={String(color)} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: "Profile", tabBarIcon: ({ color }) => <Ionicons size={22} name="person-outline" color={String(color)} /> }}
      />
      <Tabs.Screen name="profile-edit" options={{ href: null }} />
    </Tabs>
  );
}
