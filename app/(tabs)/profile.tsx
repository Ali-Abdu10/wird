import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { Avatar, Card, SectionHeader } from "@/components/ui/wird-ui";
import { PreferenceControls as Controls } from "@/components/ui/preference-controls";

const settings = [{ icon: "person-outline", label: "Edit profile" }, { icon: "notifications-outline", label: "Notifications" }, { icon: "lock-closed-outline", label: "Privacy" }, { icon: "information-circle-outline", label: "About WIRD" }] as const;

export default function ProfileScreen() {
  return <AppScreen><View className="gap-6"><View className="items-center gap-3"><Avatar initials="SA" color="#176B5B" size={82} /><Text className="text-2xl font-bold text-foreground">Sadiya Abdu</Text><Text className="text-sm text-muted">@sadiya · Finding steadiness one day at a time</Text></View><View className="flex-row gap-3"><Stat value="12" label="day streak" /><Stat value="3" label="groups" /><Stat value="8" label="friends" /></View><Card className="gap-5"><SectionHeader title="Preferences" /><Controls /></Card><View><SectionHeader title="Settings" />{settings.map((setting) => <View key={setting.label} className="mb-2 flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-4"><View className="h-10 w-10 items-center justify-center rounded-xl bg-background"><Ionicons name={setting.icon} size={19} color="#176B5B" /></View><Text className="flex-1 font-bold text-foreground">{setting.label}</Text><Ionicons name="chevron-forward" size={19} color="#8A9298" /></View>)}</View><Link href="/(auth)/welcome" className="rounded-2xl border border-error/30 p-4 text-center font-bold text-error">Log out of preview</Link></View></AppScreen>;
}

function Stat({ value, label }: { value: string; label: string }) { return <View className="flex-1 items-center gap-1 rounded-2xl border border-border bg-surface p-3"><Text className="text-2xl font-bold text-primary">{value}</Text><Text className="text-[11px] text-muted">{label}</Text></View>; }
