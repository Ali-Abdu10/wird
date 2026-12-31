import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HapticTab } from "@/components/haptic-tab";
import { useColors } from "@/hooks/use-colors";
import { useLocalization } from "@/lib/localization-provider";
import { sizing, typography } from "@/theme";

export interface BottomNavItem {
  name: string;
  title: string;
  activeIcon: keyof typeof Ionicons.glyphMap;
  inactiveIcon: keyof typeof Ionicons.glyphMap;
}

export interface BottomNavigationProps {
  items: BottomNavItem[];
  hiddenRoutes?: string[];
}

/**
 * Single source of truth for the WIRD bottom tab bar using centralized tokens,
 * safe-area spacing, hairline border separation, and RTL-safe layout.
 */
export function BottomNavigation({ items, hiddenRoutes = [] }: BottomNavigationProps) {
  const colors = useColors();
  const { direction } = useLocalization();
  const insets = useSafeAreaInsets();
  const bottomPadding = Platform.OS === "web" ? 12 : Math.max(insets.bottom, 10);
  const tabBarHeight = sizing.tabBarBaseHeight + bottomPadding;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarActiveTintColor: colors.primaryText,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: {
          ...typography.tabLabel,
          marginTop: 2,
        },
        tabBarStyle: {
          direction,
          height: tabBarHeight,
          paddingTop: 8,
          paddingBottom: bottomPadding,
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: sizing.dividerThickness,
          elevation: 0,
          shadowOpacity: 0,
        },
      }}
    >
      {items.map((item) => (
        <Tabs.Screen
          key={item.name}
          name={item.name}
          options={{
            title: item.title,
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? item.activeIcon : item.inactiveIcon}
                size={focused ? size + 1 : size}
                color={String(color)}
              />
            ),
          }}
        />
      ))}
      {hiddenRoutes.map((name) => (
        <Tabs.Screen key={name} name={name} options={{ href: null }} />
      ))}
    </Tabs>
  );
}
