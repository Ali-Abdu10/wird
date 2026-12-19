import { Redirect } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { useAuth } from "@/lib/auth-provider";
import { useColors } from "@/hooks/use-colors";

export default function EntryRoute() {
  const { status } = useAuth();
  const colors = useColors();
  if (status === "loading") return <AppScreen scroll={false}><View className="flex-1 items-center justify-center gap-4"><ActivityIndicator color={colors.primary} /><Text className="text-sm text-muted">Restoring your session…</Text></View></AppScreen>;
  if (status === "authenticated") return <Redirect href="/(tabs)" />;
  if (status === "verification_pending") return <Redirect href="/(auth)/verify" />;
  return <Redirect href="/(auth)/welcome" />;
}
