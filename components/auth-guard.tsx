import { Redirect, usePathname } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";

/**
 * Guards protected routes against unauthenticated access while preserving
 * the intended destination so the user can return after signing in.
 */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { status, setIntendedRoute } = useAuth();
  const { t } = useLocalization();
  const colors = useColors();
  const pathname = usePathname();

  useEffect(() => {
    if (
      status !== "loading" &&
      status !== "authenticated" &&
      pathname &&
      !pathname.startsWith("/(auth)")
    ) {
      setIntendedRoute(pathname);
    }
  }, [pathname, setIntendedRoute, status]);

  if (status === "loading") {
    return (
      <AppScreen scroll={false}>
        <View className="flex-1 items-center justify-center gap-4">
          <ActivityIndicator color={colors.primary} />
          <Text className="text-sm text-muted">{t("auth.restoringSession")}</Text>
        </View>
      </AppScreen>
    );
  }

  if (status === "verification_pending") {
    return <Redirect href="/(auth)/verify" />;
  }

  if (status !== "authenticated") {
    return <Redirect href="/(auth)/welcome" />;
  }

  return <>{children}</>;
}
