import { Link } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Modal, Text, View } from "react-native";

import { AppScreen } from "@/components/ui/app-screen";
import {
  Avatar,
  Card,
  EmptyState,
  InputField,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
} from "@/components/ui/wird-ui";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/lib/auth-provider";
import { createGroup, listMyGroups } from "@/services/supabase/social";
import type { Group } from "@/types/domain";

export default function GroupsScreen() {
  const { session, profile } = useAuth();
  const colors = useColors();
  const userId = session?.user?.id ?? "";
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await listMyGroups();
    if (result.error) {
      setError(result.error);
      setGroups([]);
    } else {
      setGroups(result.data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Group name must be at least 2 characters.");
      return;
    }
    if (!userId) return;
    setCreating(true);
    setError(null);
    const result = await createGroup({
      name: trimmed,
      description: description.trim() || undefined,
      creatorId: userId,
      timezone: profile?.timezone ?? "UTC",
    });
    setCreating(false);
    if (result.error || !result.data) {
      setError(result.error ?? "Could not create group.");
      return;
    }
    setName("");
    setDescription("");
    setShowCreate(false);
    await load();
  };

  return (
    <AppScreen>
      <View className="gap-6">
        <View className="flex-row items-end justify-between">
          <View>
            <Text className="text-sm font-bold uppercase tracking-[2px] text-primary">
              Shared rhythm
            </Text>
            <Text className="text-3xl font-bold text-foreground">Groups</Text>
          </View>
          <PrimaryButton title="New group" icon="add" compact onPress={() => setShowCreate(true)} />
        </View>

        <View className="rounded-3xl bg-primary p-5">
          <Text className="text-sm font-bold text-background/70">PRIVATE READING CIRCLES</Text>
          <Text className="mt-1 text-4xl font-bold text-background">{groups.length}</Text>
          <Text className="mt-1 text-sm text-background/80">
            A shared rhythm, never a competition.
          </Text>
        </View>

        {error ? (
          <View className="gap-2 rounded-2xl bg-error/10 p-3">
            <Text className="text-sm text-error">{error}</Text>
            <SecondaryButton title="Retry" compact onPress={() => void load()} />
          </View>
        ) : null}

        {loading ? (
          <View className="items-center py-8">
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <View>
            <SectionHeader title={`${groups.length} active groups`} />
            {groups.length > 0 ? (
              groups.map((group) => (
                <Link key={group.id} href={`/group/${group.id}` as never} className="mb-3">
                  <Card className="gap-3">
                    <View className="flex-row items-center gap-3">
                      <Avatar
                        initials={group.name.slice(0, 2).toUpperCase()}
                        color="#176B5B"
                        size={48}
                      />
                      <View className="flex-1">
                        <Text className="text-base font-bold text-foreground">{group.name}</Text>
                        <Text className="text-xs text-muted">
                          {group.description || `Timezone: ${group.timezone}`}
                        </Text>
                      </View>
                      <Text className="text-xs font-bold text-primary">Private</Text>
                    </View>
                  </Card>
                </Link>
              ))
            ) : (
              <EmptyState
                icon="people-circle-outline"
                title="No groups yet"
                description="Create a private group to share a daily Quran wird with people you trust."
              />
            )}
          </View>
        )}
      </View>

      <Modal
        visible={showCreate}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreate(false)}
      >
        <View className="flex-1 justify-end bg-black/40">
          <View className="gap-5 rounded-t-[32px] bg-background p-6">
            <View className="flex-row items-center justify-between">
              <Text className="text-2xl font-bold text-foreground">Create a group</Text>
              <SecondaryButton title="Close" compact onPress={() => setShowCreate(false)} />
            </View>
            <InputField
              label="Group name"
              value={name}
              onChangeText={setName}
              placeholder="e.g. Morning pages"
            />
            <InputField
              label="Description (optional)"
              value={description}
              onChangeText={setDescription}
              placeholder="A short note about your reading rhythm"
            />
            <Text className="text-sm leading-5 text-muted">
              Your group&apos;s daily window uses timezone: {profile?.timezone ?? "UTC"}.
            </Text>
            <PrimaryButton
              title={creating ? "Creating…" : "Create group"}
              onPress={() => void handleCreate()}
            />
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}
