import { useEffect } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Linking from "expo-linking";

import { AppScreen } from "@/components/ui/app-screen";
import { getSupabaseClient } from "@/services/supabase/client";

export default function AuthCallbackScreen() {
  const params = useLocalSearchParams<{ type?: string; access_token?: string; refresh_token?: string }>();
  useEffect(() => {
    let active = true;
    const complete = async () => {
      const initialUrl = await Linking.getInitialURL();
      const hashParams = new URLSearchParams(initialUrl?.split("#")[1]?.split("?")[0] ?? "");
      const type = params.type ?? hashParams.get("type") ?? undefined;
      const accessToken = params.access_token ?? hashParams.get("access_token") ?? undefined;
      const refreshToken = params.refresh_token ?? hashParams.get("refresh_token") ?? undefined;
      if (type === "recovery") { if (active) router.replace("/(auth)/reset" as never); return; }
      const supabase = getSupabaseClient();
      if (supabase && accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
        if (active) router.replace(error ? "/(auth)/welcome" as never : "/(tabs)" as never);
        return;
      }
      if (active) router.replace("/(auth)/welcome" as never);
    };
    void complete();
    return () => { active = false; };
  }, [params.access_token, params.refresh_token, params.type]);
  return <AppScreen scroll={false}><View className="flex-1 items-center justify-center gap-4"><ActivityIndicator /><Text className="text-sm text-muted">Completing secure sign-in…</Text></View></AppScreen>;
}
