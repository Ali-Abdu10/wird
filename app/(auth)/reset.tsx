import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { InputField, PrimaryButton } from "@/components/ui/wird-ui";
import { updatePassword } from "@/services/supabase/auth";
import { validatePassword } from "@/features/auth/validation";

export default function ResetPasswordScreen() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const submit = async () => { if (!validatePassword(password)) { setMessage("Use at least 8 characters with a letter and a number."); return; } if (password !== confirmation) { setMessage("Passwords do not match."); return; } const result = await updatePassword(password); setMessage(result.error ?? "Password updated. You can log in with your new password."); if (!result.error) setTimeout(() => router.replace("/(auth)/login" as never), 700); };
  return <AppScreen><View className="gap-7 pt-8"><View className="gap-2"><Text className="text-sm font-bold uppercase tracking-[2px] text-primary">New password</Text><Text className="text-4xl font-bold text-foreground">Choose a fresh start.</Text><Text className="text-base leading-6 text-muted">Use a password you haven&apos;t used here before.</Text></View><InputField label="New password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry /><InputField label="Confirm password" value={confirmation} onChangeText={setConfirmation} placeholder="Repeat your password" secureTextEntry />{message ? <Text className="rounded-2xl bg-primary/10 p-3 text-sm leading-5 text-primary">{message}</Text> : null}<PrimaryButton title="Update password" onPress={submit} /></View></AppScreen>;
}
