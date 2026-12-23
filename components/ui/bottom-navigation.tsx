import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/use-colors";

const icons = {
  index: { active: "home", inactive: "home-outline" },
  friends: { active: "people", inactive: "people-outline" },
  groups: { active: "people-circle", inactive: "people-circle-outline" },
  activity: { active: "calendar", inactive: "calendar-outline" },
  profile: { active: "person", inactive: "person-outline" },
} as const;

export function BottomNavigation() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const bottom = Platform.OS === "web" ? 12 : Math.max(insets.bottom, 10);

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          height: 66 + bottom,
          paddingTop: 8,
          paddingBottom: bottom,
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700",
          marginTop: 2,
        },
        tabBarIcon: ({ color, size, focused }) => {
          const pair = icons[route.name as keyof typeof icons];
          const iconName = pair
            ? focused
              ? pair.active
              : pair.inactive
            : "ellipse-outline";
          return (
            <Ionicons
              name={iconName}
              size={focused ? size + 1 : size}
              color={String(color)}
            />
          );
        },
      })}
    />
  );
}
