import { Ionicons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { InputField, PrimaryButton } from "@/components/ui/wird-ui";
import { validateEmail } from "@/features/auth/validation";
import { useAuth } from "@/lib/auth-provider";
import { login } from "@/services/supabase/auth";

export default function LoginScreen() {
  const { consumeIntendedRoute } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async () => { setMessage(""); if (!validateEmail(email) || !password) { setMessage("Enter a valid email and password."); return; } setLoading(true); const result = await login(email, password); setLoading(false); if (result.error) { setMessage(result.error); return; } const target = consumeIntendedRoute() ?? "/(tabs)"; router.replace(target as never); };
  return <AppScreen><View className="gap-8 pt-6"><View className="gap-2"><Text className="text-sm font-bold uppercase tracking-[2px] text-primary">Welcome back</Text><Text className="text-4xl font-bold text-foreground">Return to your wird.</Text><Text className="text-base leading-6 text-muted">A calm space for the habit you want to keep.</Text></View><View className="gap-4"><InputField label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" /><View className="gap-2"><InputField label="Password" value={password} onChangeText={setPassword} placeholder="Your password" secureTextEntry={!showPassword} /><Pressable onPress={() => setShowPassword((value) => !value)} className="flex-row items-center gap-2 self-end"><Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={16} color="#176B5B" /><Text className="text-sm font-bold text-primary">{showPassword ? "Hide password" : "Show password"}</Text></Pressable></View><Link href="/(auth)/forgot" className="text-right text-sm font-bold text-primary">Forgot password?</Link></View>{message ? <Text className="rounded-2xl bg-error/10 p-3 text-sm leading-5 text-error">{message}</Text> : null}<PrimaryButton title={loading ? "Logging in…" : "Log in"} onPress={submit} /><Link href="/(auth)/register" className="text-center text-sm font-bold text-primary">New to WIRD? Create an account</Link></View></AppScreen>;
}
