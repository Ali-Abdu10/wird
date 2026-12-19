import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { useMemo, useState } from "react";
import { Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import { Avatar, Card, EmptyState, Pill, PrimaryButton, SearchField, SectionHeader } from "@/components/ui/wird-ui";
import { mockFriends, mockRequests, type Friend } from "@/features/mock-data";

export default function FriendsScreen() {
  const [query, setQuery] = useState("");
  const [requests, setRequests] = useState(mockRequests);
  const [friends, setFriends] = useState<Friend[]>(mockFriends);
  const [feedback, setFeedback] = useState("");
  const filtered = useMemo(() => friends.filter((friend) => `${friend.name} ${friend.username}`.toLowerCase().includes(query.toLowerCase())), [friends, query]);
  const accept = (id: string) => { const request = requests.find((item) => item.id === id); if (!request) return; setRequests((items) => items.filter((item) => item.id !== id)); setFriends((items) => [...items, { ...request, id: `friend-${id}`, streak: 0, activity: "Just joined your circle" }]); setFeedback(`${request.name} is now in your circle.`); };
  return <AppScreen><View className="gap-6"><View className="flex-row items-end justify-between"><View><Text className="text-sm font-bold uppercase tracking-[2px] text-primary">Your circle</Text><Text className="text-3xl font-bold text-foreground">Friends</Text></View><Link href="/friends/add" className="h-11 w-11 items-center justify-center rounded-full bg-primary"><Ionicons name="person-add-outline" size={20} color="#F4F0E7" /></Link></View><SearchField value={query} onChangeText={setQuery} placeholder="Search your friends" />{feedback ? <View className="rounded-2xl bg-success/10 p-3"><Text className="text-sm font-bold text-success">{feedback}</Text></View> : null}{requests.length > 0 ? <View><SectionHeader title="Friend requests" action={`${requests.length} new`} /><Card className="gap-4">{requests.map((request) => <View key={request.id} className="flex-row items-center gap-3"><Avatar initials={request.initials} color={request.color} size={44} /><View className="flex-1"><Text className="font-bold text-foreground">{request.name}</Text><Text className="text-xs text-muted">@{request.username}</Text></View><PrimaryButton title="Accept" compact onPress={() => accept(request.id)} /></View>)}</Card></View> : null}<View><SectionHeader title={`${filtered.length} friends`} />{filtered.length ? filtered.map((friend) => <View key={friend.id} className="mb-3 flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-4"><Avatar initials={friend.initials} color={friend.color} size={46} online={friend.online} /><View className="flex-1"><Text className="font-bold text-foreground">{friend.name}</Text><Text className="text-xs text-muted">@{friend.username} · {friend.activity}</Text></View><View className="items-end gap-1"><Pill label={`${friend.streak} day streak`} tone={friend.streak > 10 ? "success" : "neutral"} /></View></View>) : <EmptyState icon="people-outline" title="No friends found" description="Try another name or invite someone who helps you stay steady." />}</View><View className="rounded-3xl bg-primary p-5"><Text className="text-xl font-bold text-background">A private circle, by design.</Text><Text className="mt-2 text-sm leading-5 text-background/80">Achievements and activity stay visible only to friends and relevant groups.</Text></View></View></AppScreen>;
}
