import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { AppScreen } from "@/components/ui/app-screen";
import { Avatar, Card, SectionHeader } from "@/components/ui/wird-ui";

const notifications = [
  { id: "1", title: "Maryam completed her wird", detail: "Family Wird · 2 hours ago", initials: "MH", color: "#D9A441", unread: true },
  { id: "2", title: "Your group is keeping steady", detail: "Family Wird reached a 14 day streak", initials: "FW", color: "#176B5B", unread: true },
  { id: "3", title: "A quiet reminder", detail: "Your daily wird is waiting for you", initials: "W", color: "#647B91", unread: false },
];

export default function NotificationsScreen() {
  return <AuthGuard><AppScreen><View className="gap-6"><View><Text className="text-sm font-bold uppercase tracking-[2px] text-primary">Stay close</Text><Text className="text-3xl font-bold text-foreground">Notifications</Text></View><Card className="gap-1"><SectionHeader title="Today" action="Mark all read" href="/notifications" />{notifications.map((notification) => <View key={notification.id} className="flex-row items-center gap-3 border-b border-border py-4 last:border-b-0"><Avatar initials={notification.initials} color={notification.color} size={44} /><View className="flex-1"><Text className="font-bold text-foreground">{notification.title}</Text><Text className="mt-1 text-xs leading-4 text-muted">{notification.detail}</Text></View>{notification.unread ? <View className="h-2.5 w-2.5 rounded-full bg-primary" /> : <Ionicons name="checkmark-done-outline" size={18} color="#8A9298" />}</View>)}</Card><View className="flex-row gap-3 rounded-3xl bg-primary/10 p-5"><Ionicons name="shield-checkmark-outline" size={22} color="#176B5B" /><Text className="flex-1 text-sm leading-5 text-primary">Notifications in WIRD are limited to helpful reminders, invitations, and encouragement from your private circles.</Text></View></View></AppScreen></AuthGuard>;
}
