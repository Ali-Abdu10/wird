import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HapticTab } from "@/components/haptic-tab";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";

export default function TabLayout() {
  const { status } = useAuth();
  const { language } = useLocalization();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isAr = language === "ar";
  const bottomPadding = Platform.OS === "web" ? 12 : Math.max(insets.bottom, 12);
  const tabBarHeight = 72 + bottomPadding;

  if (status === "loading") return null;
  if (status !== "authenticated") return <Redirect href="/(auth)/welcome" />;

  return (
    <Tabs screenOptions={{
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.muted,
      headerShown: false,
      tabBarButton: HapticTab,
      tabBarLabelStyle: { fontSize: 11, fontWeight: "700", marginTop: 3 },
      tabBarIconStyle: { marginTop: 2 },
      tabBarStyle: {
        height: tabBarHeight,
        paddingTop: 9,
        paddingBottom: bottomPadding,
        marginHorizontal: Platform.OS === "web" ? 0 : 12,
        marginBottom: Platform.OS === "web" ? 0 : 6,
        backgroundColor: colors.surface,
        borderTopWidth: 0,
        borderRadius: Platform.OS === "web" ? 0 : 24,
        shadowColor: "#102B25",
        shadowOffset: { width: 0, height: -5 },
        shadowOpacity: Platform.OS === "web" ? 0 : 0.08,
        shadowRadius: 18,
        elevation: Platform.OS === "web" ? 0 : 7,
      },
    }}>
      <Tabs.Screen name="index" options={{ title: isAr ? "وِرد" : "WIRD", tabBarIcon: ({ color, size, focused }) =>
        <Ionicons size={focused ? size + 1 : size} name={focused ? "home" : "home-outline"} color={String(color)} /> }} />
      <Tabs.Screen name="friends" options={{ title: isAr ? "الأصدقاء" : "Friends", tabBarIcon: ({ color, size, focused }) =>
        <Ionicons size={focused ? size + 1 : size} name={focused ? "people" : "people-outline"} color={String(color)} /> }} />
      <Tabs.Screen name="groups" options={{ title: isAr ? "المجموعات" : "Groups", tabBarIcon: ({ color, size, focused }) =>
        <Ionicons size={focused ? size + 1 : size} name={focused ? "people-circle" : "people-circle-outline"} color={String(color)} /> }} />
      <Tabs.Screen name="activity" options={{ title: isAr ? "النشاط" : "Activity", tabBarIcon: ({ color, size, focused }) =>
        <Ionicons size={focused ? size + 1 : size} name={focused ? "calendar" : "calendar-outline"} color={String(color)} /> }} />
      <Tabs.Screen name="profile" options={{ title: isAr ? "حسابي" : "Profile", tabBarIcon: ({ color, size, focused }) =>
        <Ionicons size={focused ? size + 1 : size} name={focused ? "person" : "person-outline"} color={String(color)} /> }} />
      <Tabs.Screen name="profile-edit" options={{ href: null }} />
    </Tabs>
  );
}
