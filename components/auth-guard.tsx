import { Redirect, usePathname } from "expo-router";
import { useEffect } from "react";

import { LoadingView, Screen } from "@/components/ui";
import { useAuth } from "@/lib/auth-provider";
import { useLocalization } from "@/lib/localization-provider";

/**
 * Guards protected routes against unauthenticated access while preserving
 * the intended destination so the user can return after signing in.
 */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { status, setIntendedRoute } = useAuth();
  const { language } = useLocalization();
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
      <Screen scroll={false}>
        <LoadingView
          label={
            language === "ar" ? "جارٍ استعادة جلستك…" : "Restoring your session…"
          }
        />
      </Screen>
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
