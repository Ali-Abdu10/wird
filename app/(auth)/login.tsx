import { Ionicons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { InputField, PrimaryButton } from "@/components/ui/wird-ui";

export default function LoginScreen() {
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  return <AppScreen><View className="gap-8 pt-6"><View className="gap-2"><Text className="text-sm font-bold uppercase tracking-[2px] text-primary">Welcome back</Text><Text className="text-4xl font-bold text-foreground">Return to your wird.</Text><Text className="text-base leading-6 text-muted">A calm space for the habit you want to keep.</Text></View><View className="gap-4"><InputField label="Email" placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" /><View className="gap-2"><InputField label="Password" placeholder="Your password" secureTextEntry={!showPassword} /><Pressable onPress={() => setShowPassword((value) => !value)} className="flex-row items-center gap-2 self-end"><Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={16} color="#176B5B" /><Text className="text-sm font-bold text-primary">{showPassword ? "Hide password" : "Show password"}</Text></Pressable></View><Pressable onPress={() => setMessage("Password reset is available in the authentication phase.")}><Text className="text-right text-sm font-bold text-primary">Forgot password?</Text></Pressable></View>{message ? <Text className="rounded-2xl bg-primary/10 p-3 text-sm leading-5 text-primary">{message}</Text> : null}<PrimaryButton title="Log in (preview)" onPress={() => router.replace("/(tabs)" as never)} /><Link href="/(auth)/register" className="text-center text-sm font-bold text-primary">New to WIRD? Create an account</Link></View></AppScreen>;
}
