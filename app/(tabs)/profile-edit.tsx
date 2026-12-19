import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { InputField, PrimaryButton } from "@/components/ui/wird-ui";
import { validateDisplayName, validateUsername } from "@/features/auth/validation";
import { useAuth } from "@/lib/auth-provider";
import { updateProfile } from "@/services/supabase/auth";

export default function ProfileEditScreen() {
  const { profile, session, refreshProfile } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [username, setUsername] = useState(profile?.username ?? "");
  const [timezone, setTimezone] = useState(profile?.timezone ?? "UTC");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const save = async () => { if (!session?.user || !validateDisplayName(displayName) || !validateUsername(username) || !timezone.trim()) { setMessage("Check your display name, username, and timezone."); return; } setLoading(true); const result = await updateProfile(session.user.id, { displayName, username, timezone }); setLoading(false); if (result.error) { setMessage(result.error); return; } await refreshProfile(); setMessage("Profile updated successfully."); };
  return <AppScreen><View className="gap-6 pt-4"><View className="gap-2"><Text className="text-sm font-bold uppercase tracking-[2px] text-primary">Your details</Text><Text className="text-3xl font-bold text-foreground">Edit profile</Text><Text className="text-sm leading-5 text-muted">Only your profile fields can be changed. Your email is managed by Supabase Auth.</Text></View><InputField label="Email" value={session?.user.email ?? ""} editable={false} /><InputField label="Display name" value={displayName} onChangeText={setDisplayName} placeholder="Your display name" /><InputField label="Username" value={username} onChangeText={setUsername} placeholder="yourname" autoCapitalize="none" /><InputField label="Timezone" value={timezone} onChangeText={setTimezone} placeholder="Africa/Cairo" />{profile?.createdAt ? <Text className="text-xs text-muted">Account created {new Date(profile.createdAt).toLocaleDateString()}</Text> : null}{message ? <Text className="rounded-2xl bg-primary/10 p-3 text-sm font-bold text-primary">{message}</Text> : null}<PrimaryButton title={loading ? "Saving…" : "Save changes"} onPress={save} /><Text onPress={() => router.back()} className="text-center text-sm font-bold text-muted">Cancel</Text></View></AppScreen>;
}
