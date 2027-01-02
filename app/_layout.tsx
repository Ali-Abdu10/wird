import "@/global.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";
import "@/lib/_core/nativewind-pressable";
import { ToastProvider } from "@/components/ui";
import { ThemeProvider, useThemeContext } from "@/lib/theme-provider";
import { LocalizationProvider } from "@/lib/localization-provider";
import { AuthProvider } from "@/lib/auth-provider";
import { configureReminderNotifications } from "@/lib/reminders";
import { SafeAreaProvider, initialWindowMetrics } from "react-native-safe-area-context";

const FALLBACK_METRICS = {
  insets: { top: 0, right: 0, bottom: 0, left: 0 },
  frame: { x: 0, y: 0, width: 0, height: 0 },
};

export const unstable_settings = {
  anchor: "(tabs)",
};

function ThemedStatusBar() {
  const { isDark } = useThemeContext();
  return <StatusBar style={isDark ? "light" : "dark"} />;
}

export default function RootLayout() {
  // Create the client once and reuse it
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Disable automatic refetching on window focus for mobile
            refetchOnWindowFocus: false,
            // Retry failed requests once
            retry: 1,
          },
        },
      }),
  );

  useEffect(() => {
    configureReminderNotifications();
  }, []);

  // Ensure minimum 8px padding for top and bottom on mobile
  const providerInitialMetrics = useMemo(() => {
    const metrics = initialWindowMetrics ?? FALLBACK_METRICS;
    return {
      ...metrics,
      insets: {
        ...metrics.insets,
        top: Math.max(metrics.insets.top, 16),
        bottom: Math.max(metrics.insets.bottom, 12),
      },
    };
  }, []);

  const content = (
    <ToastProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <QueryClientProvider client={queryClient}>
          {/* Default to hiding native headers so raw route segments don't appear (e.g. "(tabs)", "products/[id]"). */}
          {/* If a screen needs the native header, explicitly enable it and set a human title via Stack.Screen options. */}
          {/* in order for ios apps tab switching to work properly, use presentation: "fullScreenModal" for login page, whenever you decide to use presentation: "modal*/}
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="auth/callback" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="profile-edit" />
            <Stack.Screen name="quran" />
            <Stack.Screen name="notifications" />
          </Stack>
          <ThemedStatusBar />
        </QueryClientProvider>
      </GestureHandlerRootView>
    </ToastProvider>
  );

  return (
    <ThemeProvider>
      <LocalizationProvider>
        <AuthProvider>
          <SafeAreaProvider initialMetrics={providerInitialMetrics}>{content}</SafeAreaProvider>
        </AuthProvider>
      </LocalizationProvider>
    </ThemeProvider>
  );
}
