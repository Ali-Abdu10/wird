import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { AppScreen } from "@/components/ui/app-screen";
import { Avatar, Card, Pill, ProgressBar, SectionHeader } from "@/components/ui/wird-ui";
import { mockGroups, mockFriends } from "@/features/mock-data";

export default function GroupDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const group = mockGroups.find((item) => item.id === id) ?? mockGroups[0];
  const done = group.completed;
  return <AuthGuard><AppScreen><Stack.Screen options={{ title: group.name }} /><View className="gap-6"><View className="items-center gap-3"><Avatar initials={group.initials} color={group.color} size={78} /><Text className="text-3xl font-bold text-foreground">{group.name}</Text><Text className="text-sm text-muted">{group.members} members · Private group</Text></View><Card className="gap-4"><View className="flex-row items-center justify-between"><View><Text className="text-sm text-muted">Group streak</Text><Text className="text-3xl font-bold text-foreground">{group.streak} days</Text></View><Pill label="Steady" tone="success" /></View><View className="flex-row justify-between"><Text className="text-sm font-bold text-muted">Today&apos;s wird</Text><Text className="text-sm font-bold text-foreground">{group.target}</Text></View><ProgressBar value={(done / group.members) * 100} /><Text className="text-xs text-muted">{done} of {group.members} members completed today</Text></Card><Card className="gap-4"><View className="flex-row items-center gap-3"><View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary/10"><Ionicons name="book-outline" size={22} color="#176B5B" /></View><View className="flex-1"><Text className="font-bold text-foreground">Your completion</Text><Text className="text-xs text-muted">Local preview only</Text></View><Pill label="Completed" tone="success" /></View></Card><View><SectionHeader title="Members" action="Invite" href="/friends/add" />{mockFriends.slice(0, group.members > 5 ? 4 : 3).map((friend, index) => <View key={friend.id} className="mb-3 flex-row items-center gap-3"><Avatar initials={friend.initials} color={friend.color} size={42} online={friend.online} /><View className="flex-1"><Text className="font-bold text-foreground">{friend.name}</Text><Text className="text-xs text-muted">{index === 0 ? "Group creator" : `${friend.streak} day personal streak`}</Text></View><Ionicons name={index < done ? "checkmark-circle" : "ellipse-outline"} size={22} color={index < done ? "#4CAF72" : "#A9B0B5"} /></View>)}</View></View></AppScreen></AuthGuard>;
}
