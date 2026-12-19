import { Link, router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { InputField, PrimaryButton } from "@/components/ui/wird-ui";

export default function RegisterScreen() {
  const [accepted, setAccepted] = useState(false);
  const [message, setMessage] = useState("");
  const createPreview = () => { if (!accepted) { setMessage("Please accept the community promise to continue."); return; } router.replace("/(tabs)" as never); };
  return <AppScreen><View className="gap-7 pt-4"><View className="gap-2"><Text className="text-sm font-bold uppercase tracking-[2px] text-primary">Start gently</Text><Text className="text-4xl font-bold text-foreground">Make room for your wird.</Text><Text className="text-base leading-6 text-muted">This is a local preview. Your account will be connected in Phase 3.</Text></View><View className="gap-4"><InputField label="Display name" placeholder="How friends see you" /><InputField label="Username" placeholder="@yourname" autoCapitalize="none" /><InputField label="Email" placeholder="you@example.com" keyboardType="email-address" /><InputField label="Password" placeholder="At least 8 characters" secureTextEntry /><InputField label="Confirm password" placeholder="Repeat your password" secureTextEntry /></View><Pressable onPress={() => setAccepted((value) => !value)} className="flex-row items-start gap-3"><View className={`mt-0.5 h-6 w-6 items-center justify-center rounded-lg border ${accepted ? "border-primary bg-primary" : "border-border bg-surface"}`}>{accepted ? <Text className="font-bold text-background">✓</Text> : null}</View><Text className="flex-1 text-sm leading-5 text-muted">I will use WIRD as a private, encouraging space—not a place for judgment or competition.</Text></Pressable>{message ? <Text className="text-sm font-bold text-error">{message}</Text> : null}<PrimaryButton title="Create preview profile" onPress={createPreview} /><Link href="/(auth)/login" className="text-center text-sm font-bold text-primary">Already have an account? Log in</Link></View></AppScreen>;
}
