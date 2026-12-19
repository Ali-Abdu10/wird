import { Link, router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { InputField, PrimaryButton } from "@/components/ui/wird-ui";
import { getRegistrationErrors } from "@/features/auth/validation";
import { register } from "@/services/supabase/auth";

export default function RegisterScreen() {
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async () => { setMessage(""); const errors = getRegistrationErrors({ displayName, username, email, password, confirmation }); if (!accepted) { setMessage("Please accept the community promise to continue."); return; } const firstError = Object.values(errors)[0]; if (firstError) { setMessage(firstError); return; } setLoading(true); const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; const result = await register({ displayName, username, email, password, timezone }); setLoading(false); if (result.error) { setMessage(result.error); return; } if (result.data?.needsVerification) { router.replace({ pathname: "/(auth)/verify", params: { email } } as never); return; } router.replace("/(tabs)" as never); };
  return <AppScreen><View className="gap-7 pt-4"><View className="gap-2"><Text className="text-sm font-bold uppercase tracking-[2px] text-primary">Start gently</Text><Text className="text-4xl font-bold text-foreground">Make room for your wird.</Text><Text className="text-base leading-6 text-muted">Your password is managed securely by Supabase Auth.</Text></View><View className="gap-4"><InputField label="Display name" value={displayName} onChangeText={setDisplayName} placeholder="How friends see you" /><InputField label="Username" value={username} onChangeText={setUsername} placeholder="yourname" autoCapitalize="none" /><InputField label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" /><InputField label="Password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry /><InputField label="Confirm password" value={confirmation} onChangeText={setConfirmation} placeholder="Repeat your password" secureTextEntry /></View><Pressable onPress={() => setAccepted((value) => !value)} className="flex-row items-start gap-3"><View className={`mt-0.5 h-6 w-6 items-center justify-center rounded-lg border ${accepted ? "border-primary bg-primary" : "border-border bg-surface"}`}>{accepted ? <Text className="font-bold text-background">✓</Text> : null}</View><Text className="flex-1 text-sm leading-5 text-muted">I will use WIRD as a private, encouraging space—not a place for judgment or competition.</Text></Pressable>{message ? <Text className="text-sm font-bold text-error">{message}</Text> : null}<PrimaryButton title={loading ? "Creating account…" : "Create account"} onPress={submit} /><Link href="/(auth)/login" className="text-center text-sm font-bold text-primary">Already have an account? Log in</Link></View></AppScreen>;
}
