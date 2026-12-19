import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { Avatar, Card, PrimaryButton, SectionHeader } from "@/components/ui/wird-ui";
import { PreferenceControls as Controls } from "@/components/ui/preference-controls";
import { useAuth } from "@/lib/auth-provider";

const settings = [{ icon: "notifications-outline", label: "Notifications" }, { icon: "lock-closed-outline", label: "Privacy" }, { icon: "information-circle-outline", label: "About WIRD" }] as const;

export default function ProfileScreen() {
  const { profile, session, logout, status } = useAuth();
  const signOut = async () => { await logout(); router.replace("/(auth)/welcome" as never); };
  if (!profile) return <AppScreen><View className="gap-4"><Text className="text-3xl font-bold text-foreground">Profile unavailable</Text><Text className="text-base leading-6 text-muted">{status === "missing_config" ? "Connect an authorized Supabase development project to load your profile." : "Your profile is still loading or could not be found."}</Text></View></AppScreen>;
  return <AppScreen><View className="gap-6"><View className="items-center gap-3"><Avatar initials={profile.displayName.slice(0, 2).toUpperCase()} color="#176B5B" size={82} /><Text className="text-2xl font-bold text-foreground">{profile.displayName}</Text><Text className="text-sm text-muted">@{profile.username}</Text><Text className="text-xs text-muted">{session?.user.email}</Text></View><View className="flex-row gap-3"><Stat value="12" label="day streak" /><Stat value="3" label="groups" /><Stat value="8" label="friends" /></View><Card className="gap-5"><SectionHeader title="Preferences" /><Controls /></Card><View><SectionHeader title="Account" /><View className="mb-2 flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-4"><View className="h-10 w-10 items-center justify-center rounded-xl bg-background"><Ionicons name="person-outline" size={19} color="#176B5B" /></View><Text onPress={() => router.push("/(tabs)/profile-edit" as never)} className="flex-1 font-bold text-foreground">Edit profile</Text><Ionicons name="chevron-forward" size={19} color="#8A9298" /></View>{settings.map((setting) => <View key={setting.label} className="mb-2 flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-4"><View className="h-10 w-10 items-center justify-center rounded-xl bg-background"><Ionicons name={setting.icon} size={19} color="#176B5B" /></View><Text className="flex-1 font-bold text-foreground">{setting.label}</Text><Ionicons name="chevron-forward" size={19} color="#8A9298" /></View>)}</View><PrimaryButton title="Log out" onPress={signOut} /></View></AppScreen>;
}

function Stat({ value, label }: { value: string; label: string }) { return <View className="flex-1 items-center gap-1 rounded-2xl border border-border bg-surface p-3"><Text className="text-2xl font-bold text-primary">{value}</Text><Text className="text-[11px] text-muted">{label}</Text></View>; }
