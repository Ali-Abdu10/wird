import { useState } from "react";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { InputField, PrimaryButton } from "@/components/ui/wird-ui";
import { requestPasswordReset } from "@/services/supabase/auth";
import { validateEmail } from "@/features/auth/validation";

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async () => { if (!validateEmail(email)) { setMessage("Enter a valid email address."); return; } setLoading(true); const result = await requestPasswordReset(email); setLoading(false); setMessage(result.error ?? "If an account matches, a recovery link will be sent."); };
  return <AppScreen><View className="gap-7 pt-8"><View className="gap-2"><Text className="text-sm font-bold uppercase tracking-[2px] text-primary">Account recovery</Text><Text className="text-4xl font-bold text-foreground">Find your way back.</Text><Text className="text-base leading-6 text-muted">Enter your email and we&apos;ll send a secure recovery link.</Text></View><InputField label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" />{message ? <Text className="rounded-2xl bg-primary/10 p-3 text-sm leading-5 text-primary">{message}</Text> : null}<PrimaryButton title={loading ? "Sending…" : "Send recovery link"} onPress={submit} /><Text className="text-xs leading-5 text-muted">For privacy, the same message is shown whether or not an account exists.</Text></View></AppScreen>;
}
