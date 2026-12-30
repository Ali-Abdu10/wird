import "@/global.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";
import { SafeAreaProvider, initialWindowMetrics } from "react-native-safe-area-context";

import { fontAssets } from "@/config/fonts";
import "@/lib/_core/nativewind-pressable";
import { AuthProvider } from "@/lib/auth-provider";
import { LocalizationProvider } from "@/lib/localization-provider";
import { ThemeProvider } from "@/lib/theme-provider";
import { configureForegroundNotificationHandler } from "@/services/notifications/local-reminders";

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  useFonts(fontAssets);

  useEffect(() => {
    configureForegroundNotificationHandler();
  }, []);

  // Create QueryClient once and reuse it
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

  // Ensure comfortable minimum top and bottom insets on mobile
  const providerInitialMetrics = useMemo(() => {
    const metrics = initialWindowMetrics ?? {
      insets: { top: 0, right: 0, bottom: 0, left: 0 },
      frame: { x: 0, y: 0, width: 0, height: 0 },
    };
    return {
      ...metrics,
      insets: {
        ...metrics.insets,
        top: Math.max(metrics.insets.top, 16),
        bottom: Math.max(metrics.insets.bottom, 12),
      },
    };
  }, []);

  return (
    <ThemeProvider>
      <LocalizationProvider>
        <AuthProvider>
          <SafeAreaProvider initialMetrics={providerInitialMetrics}>
            <GestureHandlerRootView style={{ flex: 1 }}>
              <QueryClientProvider client={queryClient}>
                {/* Default to hiding native headers so raw route segments don't appear. */}
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="index" />
                  <Stack.Screen name="(auth)" />
                  <Stack.Screen name="auth/callback" />
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="quran" />
                  <Stack.Screen name="notifications" />
                  <Stack.Screen name="notification-settings" />
                </Stack>
                <StatusBar style="auto" />
              </QueryClientProvider>
            </GestureHandlerRootView>
          </SafeAreaProvider>
        </AuthProvider>
      </LocalizationProvider>
    </ThemeProvider>
  );
}
