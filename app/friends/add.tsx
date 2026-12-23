import { useState } from "react";
import { Text, View } from "react-native";

import { AuthGuard } from "@/components/auth-guard";
import { AppScreen } from "@/components/ui/app-screen";
import { Avatar, EmptyState, PrimaryButton, SearchField } from "@/components/ui/wird-ui";
import { mockFriends } from "@/features/mock-data";

export default function AddFriendsScreen() {
  const [query, setQuery] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  const results = mockFriends.filter((friend) => `${friend.name} ${friend.username}`.toLowerCase().includes(query.toLowerCase()));
  return <AuthGuard><AppScreen><View className="gap-6"><View className="gap-1"><Text className="text-sm font-bold uppercase tracking-[2px] text-primary">Grow gently</Text><Text className="text-3xl font-bold text-foreground">Add friends</Text><Text className="text-sm leading-5 text-muted">Search by username. Requests are only mock interactions in this phase.</Text></View><SearchField value={query} onChangeText={setQuery} placeholder="Search a username" />{query && results.length === 0 ? <EmptyState icon="search-outline" title="No one found" description="Try a different username." /> : results.map((friend) => <View key={friend.id} className="flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-4"><Avatar initials={friend.initials} color={friend.color} size={46} /><View className="flex-1"><Text className="font-bold text-foreground">{friend.name}</Text><Text className="text-xs text-muted">@{friend.username}</Text></View><PrimaryButton title={sent.includes(friend.id) ? "Sent" : "Add"} compact onPress={() => setSent((items) => items.includes(friend.id) ? items : [...items, friend.id])} /></View>)}</View></AppScreen></AuthGuard>;
}
