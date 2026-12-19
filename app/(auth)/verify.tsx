import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { PrimaryButton, SecondaryButton } from "@/components/ui/wird-ui";
import { resendVerification } from "@/services/supabase/auth";

export default function VerifyScreen() {
  const { email = "your email" } = useLocalSearchParams<{ email?: string }>();
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const resend = async () => { setLoading(true); const result = await resendVerification(email); setLoading(false); setMessage(result.error ?? "A new verification email has been requested."); };
  return <AppScreen><View className="flex-1 justify-center gap-7"><View className="h-20 w-20 items-center justify-center rounded-3xl bg-primary/10"><Text className="text-4xl">@</Text></View><View className="gap-3"><Text className="text-sm font-bold uppercase tracking-[2px] text-primary">One more step</Text><Text className="text-4xl font-bold text-foreground">Check your inbox.</Text><Text className="text-base leading-7 text-muted">We sent a verification link to {email}. Confirm your email before entering your private WIRD space.</Text></View>{message ? <Text className="rounded-2xl bg-primary/10 p-3 text-sm leading-5 text-primary">{message}</Text> : null}<PrimaryButton title={loading ? "Sending…" : "Resend verification email"} onPress={resend} /><SecondaryButton title="Back to welcome" onPress={() => router.replace("/(auth)/welcome" as never)} /><Text className="text-xs leading-5 text-muted">Email delivery requires a configured Supabase email provider. This flow has not been live-tested in the current environment.</Text></View></AppScreen>;
}
